import { STARTER_SRS_CARDS } from './curriculumData.js';

const STORAGE_KEY = 'fluencyflow_b1_state_v1';

const DEFAULT_STATE = {
  settings: {
    accent: 'en-US',
    rate: 1.0,
    soundFx: true,
    geminiKey: '',
    mode: 'standard', // 'standard' (45m) | 'busy' (15m)
    theme: 'light' // 'light' | 'dark' (Dark-Teal)
  },
  stats: {
    streak: 1,
    xp: 25,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    weeklyActiveDays: [new Date().toISOString().slice(0, 10)],
    completedLessons: [],
    lessonStars: {},
    dictationChecked: 0,
    dictationCorrect: 0,
    wpmHistory: [], // { date, round1, round3 }
    roleplayTurns: 0,
    chunksPracticed: 12,
    diagnosticResult: null
  },
  notebook: [],
  srsCards: STARTER_SRS_CARDS.map(c => ({ ...c }))
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);

    const state = {
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      stats: {
        ...DEFAULT_STATE.stats,
        ...(parsed.stats || {}),
        lessonStars: { ...(parsed.stats?.lessonStars || {}) },
        weeklyActiveDays: Array.isArray(parsed.stats?.weeklyActiveDays)
          ? parsed.stats.weeklyActiveDays
          : [new Date().toISOString().slice(0, 10)]
      },
      notebook: Array.isArray(parsed.notebook) ? parsed.notebook : [],
      srsCards: Array.isArray(parsed.srsCards) && parsed.srsCards.length
        ? parsed.srsCards.map(c => {
            const seed = STARTER_SRS_CARDS.find(s => s.id === c.id);
            return seed && !c.example ? { ...c, phrase: seed.phrase, example: seed.example } : c;
          })
        : STARTER_SRS_CARDS.map(c => ({ ...c }))
    };

    // Update daily streak & weekly active days
    const today = new Date().toISOString().slice(0, 10);
    if (!state.stats.weeklyActiveDays.includes(today)) {
      state.stats.weeklyActiveDays.push(today);
      if (state.stats.weeklyActiveDays.length > 14) {
        state.stats.weeklyActiveDays = state.stats.weeklyActiveDays.slice(-14);
      }
    }
    if (state.stats.lastActiveDate !== today) {
      const prev = new Date(state.stats.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / 86400000);
      if (diffDays === 1) {
        state.stats.streak += 1;
      } else if (diffDays > 1) {
        state.stats.streak = 1;
      }
      state.stats.lastActiveDate = today;
      saveState(state);
    }
    return state;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetAllState() {
  const fresh = structuredClone(DEFAULT_STATE);
  saveState(fresh);
  return fresh;
}

export function getDueCards(state) {
  const now = Date.now();
  return state.srsCards.filter(c => (c.dueAt || 0) <= now);
}

export function awardXp(state, amount = 10) {
  state.stats.xp = (state.stats.xp || 0) + amount;
  const today = new Date().toISOString().slice(0, 10);
  if (!state.stats.weeklyActiveDays.includes(today)) {
    state.stats.weeklyActiveDays.push(today);
  }
  saveState(state);
}

export function updateLessonStars(state, lessonId, stars) {
  const prev = state.stats.lessonStars[lessonId] || 0;
  if (stars > prev) {
    state.stats.lessonStars[lessonId] = stars;
    saveState(state);
  }
}

export function addSrsCard(state, { promptVi, phrase, example = '', note = '', source = 'Thực hành' }) {
  const cleanPhrase = phrase.trim().toLowerCase();
  const exists = state.srsCards.some(c => c.phrase.trim().toLowerCase() === cleanPhrase);
  if (exists) return false;

  state.srsCards.unshift({
    id: 'srs-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    promptVi,
    phrase: phrase.trim(),
    example: example.trim(),
    note,
    source,
    intervalDays: 1,
    dueAt: 0 // Due immediately for next SRS review
  });
  state.stats.chunksPracticed += 1;
  saveState(state);
  return true;
}

export function bulkAddSrsCards(state, rawText) {
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let addedCount = 0;
  lines.forEach(line => {
    const parts = line.split(/\s*[|–—\t]\s*|\s+-\s+/);
    if (parts.length >= 2) {
      const en = parts[0].trim();
      const vi = parts.slice(1).join(' - ').trim();
      if (en && vi) {
        const ok = addSrsCard(state, {
          promptVi: vi,
          phrase: en,
          note: 'Nhập hàng loạt vào Kho SRS.',
          source: 'Nhập hàng loạt'
        });
        if (ok) addedCount++;
      }
    }
  });
  return addedCount;
}

export function gradeSrsCard(state, cardId, rating) {
  const card = state.srsCards.find(c => c.id === cardId);
  if (!card) return;

  const prev = card.intervalDays || 1;
  const now = Date.now();
  const DAY = 86400000;

  if (rating === 'again') {
    card.intervalDays = 0.2;
    card.dueAt = now + 10 * 60 * 1000; // 10 minutes
  } else if (rating === 'hard') {
    card.intervalDays = Math.max(1, Math.round(prev * 1.2));
    card.dueAt = now + card.intervalDays * DAY;
  } else if (rating === 'good') {
    card.intervalDays = Math.max(2, Math.round(prev * 2.3));
    card.dueAt = now + card.intervalDays * DAY;
  } else if (rating === 'easy') {
    card.intervalDays = Math.max(4, Math.round(prev * 3.5));
    card.dueAt = now + card.intervalDays * DAY;
  }

  saveState(state);
}

// Optional Live Gemini AI Roleplay (runs directly from browser when user provides their own API key)
export async function callGeminiRoleplay({ apiKey, persona, context, history, userText, missions }) {
  const missionNames = missions.map(m => m.label).join('; ');
  const systemInstruction = `You are ${persona}. Context: ${context}.
You are helping a Vietnamese CEFR B1 learner practice natural spoken English.
Respond naturally in 1-2 short conversational sentences (friendly, realistic spoken English).
Then provide a JSON object ONLY in this exact format:
{
  "reply": "Your natural conversational reply here",
  "nativeUpgrade": "A more natural native-speaker version of what the learner just said",
  "tipVi": "1 short encouraging tip in Vietnamese (max 20 words)"
}
Target chunks for learner: ${missionNames}.`;

  const convoText = history
    .map(m => `${m.role === 'partner' ? persona : 'Learner'}: ${m.text}`)
    .join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemInstruction}\n\nConversation so far:\n${convoText}\nLearner: ${userText}\nReturn JSON only.` }]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) throw new Error('Gemini API error');
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return JSON.parse(rawText);
}
