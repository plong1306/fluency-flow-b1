// Audio, TTS (Multi-Accent), Web Audio SFX, Live Waveform Recorder & Speech-to-Text Engine

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChime(type = 'success', enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq, start, duration, gainVal = 0.09, wave = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'success') {
    playTone(587.33, now, 0.14, 0.08, 'triangle');
    playTone(880, now + 0.09, 0.22, 0.09, 'triangle');
  } else if (type === 'error') {
    playTone(240, now, 0.16, 0.07, 'sawtooth');
    playTone(195, now + 0.1, 0.18, 0.06, 'sawtooth');
  } else if (type === 'complete') {
    playTone(523.25, now, 0.14, 0.08, 'triangle');
    playTone(659.25, now + 0.1, 0.14, 0.08, 'triangle');
    playTone(783.99, now + 0.2, 0.16, 0.08, 'triangle');
    playTone(1046.5, now + 0.32, 0.34, 0.1, 'triangle');
  } else if (type === 'tick') {
    playTone(720, now, 0.05, 0.04, 'sine');
  }
}

// Preload browser voices
let cachedVoices = [];
function refreshVoices() {
  if ('speechSynthesis' in window) {
    cachedVoices = window.speechSynthesis.getVoices();
  }
}
if ('speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

function pickVoice(accent = 'en-US') {
  if (!cachedVoices.length) refreshVoices();
  const normalized = accent.toLowerCase();
  const exact = cachedVoices.filter(v => v.lang.toLowerCase() === normalized);
  const preferred = exact.find(v => /google|natural|samantha|daniel|karen|aria|guy|libby/i.test(v.name));
  if (preferred) return preferred;
  if (exact.length) return exact[0];

  const prefix = normalized.split('-')[0];
  return cachedVoices.find(v => v.lang.toLowerCase().startsWith(prefix)) || null;
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text, { accent = 'en-US', rate = 1.0, onStart, onEnd } = {}) {
  if (!('speechSynthesis' in window)) {
    onEnd?.();
    return false;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = accent;
  utter.rate = Math.min(1.5, Math.max(0.6, rate));
  const voice = pickVoice(accent);
  if (voice) utter.voice = voice;

  utter.onstart = () => onStart?.();
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utter);
  return true;
}

// Normalize spoken English text for fair comparison (handles contractions & connected speech)
export function normalizeEnglish(str = '') {
  return str
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/\bwhaddya\b/g, 'what do you')
    .replace(/\bwanna\b/g, 'want to')
    .replace(/\bgonna\b/g, 'going to')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bi've\b/g, 'i have')
    .replace(/\bi'll\b/g, 'i will')
    .replace(/\bi'd\b/g, 'i would')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bshouldn't\b/g, 'should not')
    .replace(/\bthere's\b/g, 'there is')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\byou're\b/g, 'you are')
    .replace(/\bthat's\b/g, 'that is')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compareSpokenToTarget(spoken, target) {
  const spokenTokens = new Set(normalizeEnglish(spoken).split(' ').filter(Boolean));
  const rawTargetWords = target.split(/\s+/).filter(Boolean);
  let hits = 0;

  const items = rawTargetWords.map(word => {
    const cleanPieces = normalizeEnglish(word).split(' ').filter(Boolean);
    const matched = cleanPieces.length > 0 && cleanPieces.every(p => spokenTokens.has(p));
    if (matched) hits++;
    return { word, matched };
  });

  const score = rawTargetWords.length ? Math.round((hits / rawTargetWords.length) * 100) : 0;
  return { items, score, hits, total: rawTargetWords.length };
}

// Live Microphone Recorder + Canvas Waveform + Optional Speech-to-Text
export class VoiceRecorderSession {
  constructor() {
    this.mediaRecorder = null;
    this.stream = null;
    this.chunks = [];
    this.rafId = null;
    this.recognition = null;
    this.transcript = '';
    this.isRecording = false;
    this.startedAt = 0;
  }

  static hasSpeechRecognition() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  async start({ canvas, accent = 'en-US', onTranscript, onError }) {
    this.transcript = '';
    this.chunks = [];
    this.startedAt = Date.now();
    this.isRecording = true;

    // 1. Start SpeechRecognition if available
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        this.recognition = new SR();
        this.recognition.lang = accent;
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        let finalText = '';

        this.recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finalText += res[0].transcript + ' ';
            } else {
              interim += res[0].transcript;
            }
          }
          this.transcript = (finalText + interim).trim();
          onTranscript?.(this.transcript);
        };
        this.recognition.onerror = () => {};
        this.recognition.start();
      } catch {
        this.recognition = null;
      }
    }

    // 2. Start MediaRecorder & Canvas Visualizer
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.isRecording = false;
      onError?.('Micro trên điện thoại cần đường dẫn HTTPS (hoặc localhost). Hiện bạn vẫn dùng đầy đủ nghe giọng mẫu, gõ Roleplay, ghép Lego và đếm giờ 4/3/2 bình thường!');
      return false;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']
        .find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m));
      this.mimeType = preferredMime || '';
      this.mediaRecorder = preferredMime
        ? new MediaRecorder(this.stream, { mimeType: preferredMime })
        : new MediaRecorder(this.stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
      this.mediaRecorder.start();

      if (canvas) {
        const ctx = getAudioCtx();
        if (ctx) {
          const source = ctx.createMediaStreamSource(this.stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          this._drawWaveform(canvas, analyser);
        }
      }
      return true;
    } catch (err) {
      this.isRecording = false;
      onError?.('Không truy cập được Micro (hãy cấp quyền micro hoặc dùng chế độ gõ văn bản).');
      return false;
    }
  }

  _drawWaveform(canvas, analyser) {
    const c2d = canvas.getContext('2d');
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const draw = () => {
      if (!this.isRecording) return;
      this.rafId = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const { width, height } = canvas;
      c2d.clearRect(0, 0, width, height);

      const barCount = 28;
      const gap = 5;
      const barWidth = (width - gap * (barCount - 1)) / barCount;

      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i % dataArray.length] / 255;
        const barH = Math.max(6, val * (height - 14));
        const x = i * (barWidth + gap);
        const y = (height - barH) / 2;

        c2d.fillStyle = val > 0.45 ? '#34d399' : '#818cf8';
        c2d.beginPath();
        c2d.roundRect(x, y, barWidth, barH, 4);
        c2d.fill();
      }
    };
    draw();
  }

  stop() {
    return new Promise((resolve) => {
      this.isRecording = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.recognition) {
        try { this.recognition.stop(); } catch {}
      }

      const elapsedSec = Math.max(1, (Date.now() - this.startedAt) / 1000);

      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.chunks, { type: this.mimeType || 'audio/webm' });
          const audioUrl = URL.createObjectURL(blob);
          this._cleanupStream();
          resolve({ audioUrl, transcript: this.transcript, elapsedSec });
        };
        this.mediaRecorder.stop();
      } else {
        this._cleanupStream();
        resolve({ audioUrl: null, transcript: this.transcript, elapsedSec });
      }
    });
  }

  _cleanupStream() {
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
  }
}
