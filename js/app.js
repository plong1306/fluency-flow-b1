import {
  STAGES,
  LESSONS,
  TABOO_CARDS,
  MULTI_ACCENT_ARENA,
  PRONUNCIATION_TRAPS,
  GROWTH_STAGES,
  DIAGNOSTIC_QUIZ
} from './curriculumData.js';
import {
  speakText,
  stopSpeaking,
  playChime,
  normalizeEnglish,
  compareSpokenToTarget,
  VoiceRecorderSession
} from './audioEngine.js';
import {
  loadState,
  saveState,
  resetAllState,
  getDueCards,
  addSrsCard,
  bulkAddSrsCards,
  gradeSrsCard,
  awardXp,
  updateLessonStars,
  callGeminiRoleplay
} from './srsEngine.js';

let appState = loadState();
let currentView = 'roadmap'; // 'roadmap' | 'lesson' | 'lab' | 'srs' | 'kpi'
let activeLesson = null;
let activeStepIdx = 0;
let activeRecorder = null;
let activeTimerId = null;

// Per-lesson runtime state
let lessonSession = {};

// Lab runtime state
let labTab = 'pronunciation'; // 'pronunciation' | 'taboo' | 'accents'
let trapIdx = 0;
let trapRate = 0.9;
let trapQuizTargetIdx = null;
let trapQuizFeedback = null;
let tabooIdx = 0;
let accentIdx = 0;

// SRS runtime state
let srsRevealed = false;
let srsRecallInput = '';
let srsRecallResult = null; // null | { ok, typed }

// Diagnostic runtime state
let diagStep = 0;
let diagAnswers = [];

const mainEl = document.getElementById('main-content');
const sidebarEl = document.getElementById('sidebar');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toast(msg) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

async function cleanupActiveMedia() {
  stopSpeaking();
  if (activeTimerId) {
    clearInterval(activeTimerId);
    activeTimerId = null;
  }
  if (activeRecorder && activeRecorder.isRecording) {
    await activeRecorder.stop();
  }
  activeRecorder = null;
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0b181a' : '#4f46e5');
  const icon = isDark ? '☀️' : '🌙';
  const dBtn = document.getElementById('desktop-theme-btn');
  const mBtn = document.getElementById('mobile-theme-btn');
  if (dBtn) dBtn.textContent = icon;
  if (mBtn) mBtn.textContent = icon;
}

function setZenMode(enabled) {
  document.body.classList.toggle('zen-mode', enabled);
  document.getElementById('zen-exit-btn')?.classList.toggle('hidden', !enabled);
}

function renderStars(count = 0) {
  const full = Math.min(3, Math.max(0, count));
  return '★'.repeat(full) + '☆'.repeat(3 - full);
}

function syncLessonProgressStars() {
  if (!activeLesson) return;
  const doneCount = lessonSession.stepsDone.size;
  let stars = 0;
  if (doneCount >= 5 || lessonSession.rpDone) stars = 3;
  else if (doneCount >= 3) stars = 2;
  else if (doneCount >= 1) stars = 1;
  if (stars > 0) updateLessonStars(appState, activeLesson.id, stars);
}

function getCurrentWeekDates() {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon...
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMon);
  const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const todayIso = now.toISOString().slice(0, 10);
  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return { label, iso, isToday: iso === todayIso };
  });
}

function updateGlobalChrome() {
  const due = getDueCards(appState).length;
  document.getElementById('nav-srs-count').textContent = due;
  const mobileSrsBadge = document.getElementById('mobile-srs-count');
  if (mobileSrsBadge) {
    mobileSrsBadge.textContent = due;
    mobileSrsBadge.classList.toggle('zero', due === 0);
  }

  document.getElementById('sidebar-streak').textContent = `🔥 ${appState.stats.streak} ngày`;
  document.getElementById('mobile-streak').textContent = `🔥 ${appState.stats.streak}`;

  const mobileModeBtn = document.getElementById('mobile-mode-btn');
  if (mobileModeBtn) {
    mobileModeBtn.textContent = appState.settings.mode === 'busy' ? '⚡ 15p' : '📚 45p';
  }

  document.querySelectorAll('.nav-item, .bottom-tab').forEach(btn => {
    const isMatch = btn.dataset.view === currentView || (currentView === 'lesson' && btn.dataset.view === 'roadmap');
    btn.classList.toggle('active', isMatch);
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === appState.settings.mode);
  });

  const hintEl = document.getElementById('mode-hint');
  hintEl.textContent = appState.settings.mode === 'standard'
    ? 'Đủ 5 bước SLA: Nghe nối âm → Lego → Shadowing → 4/3/2 → Roleplay.'
    : 'Chế độ 15 phút: Tập trung nhanh Shadowing & Thực chiến Roleplay giữ nhịp phản xạ.';
}

async function navigate(view) {
  await cleanupActiveMedia();
  setZenMode(false);
  currentView = view;
  updateGlobalChrome();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCurrentView() {
  if (currentView === 'roadmap') renderRoadmap();
  else if (currentView === 'lesson') renderLessonView();
  else if (currentView === 'lab') renderLabView();
  else if (currentView === 'srs') renderSrsView();
  else if (currentView === 'kpi') renderKpiView();
}

// ============================================================================
// 1. ROADMAP VIEW
// ============================================================================
function renderRoadmap() {
  const completedCount = appState.stats.completedLessons.length;
  const pct = Math.round((completedCount / LESSONS.length) * 100);
  const diagRec = appState.stats.diagnosticResult?.recommendedLessonId;
  const nextLesson = LESSONS.find(l => l.id === diagRec && !appState.stats.completedLessons.includes(l.id))
    || LESSONS.find(l => !appState.stats.completedLessons.includes(l.id))
    || LESSONS[0];
  const latestWpm = appState.stats.wpmHistory.length
    ? appState.stats.wpmHistory[appState.stats.wpmHistory.length - 1].round3
    : 0;

  // Growth stage calculation
  const xp = appState.stats.xp || 0;
  let currentStageIdx = 0;
  GROWTH_STAGES.forEach((st, i) => {
    if (xp >= st.minXp) currentStageIdx = i;
  });
  const curStage = GROWTH_STAGES[currentStageIdx];
  const nextStage = GROWTH_STAGES[currentStageIdx + 1] || null;
  const stagePct = nextStage
    ? Math.min(100, Math.round(((xp - curStage.minXp) / (nextStage.minXp - curStage.minXp)) * 100))
    : 100;

  const weekDays = getCurrentWeekDates();
  const activeDaysSet = new Set(appState.stats.weeklyActiveDays || []);

  let html = `
    <section class="hero-banner">
      <div>
        <div class="hero-eyebrow">⚡ Lộ trình khoa học SLA • Tối giản 80/20</div>
        <h1 class="hero-title">Từ B1 "Ngại Nói" → Giao Tiếp Tự Tin Với Người Nước Ngoài</h1>
        <p class="hero-desc">
          Không học lý thuyết chữ khô khan. Mỗi bài học là một vòng thực hành trực tiếp: giải mã nối âm, ghép khối Lego, nhại sóng âm Shadowing, bứt tốc 4/3/2 và đóng vai hội thoại thực chiến.
        </p>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-white" id="hero-start-btn">▶ Bắt đầu: ${escapeHtml(nextLesson.week)}</button>
          <button class="btn btn-ghost" style="color:#fff; border-color:rgba(255,255,255,0.32);" id="hero-diag-btn">🧭 Test nhanh 2 phút</button>
        </div>
      </div>
      <div class="hero-stats">
        <div>
          <div class="mini-stat-value">${completedCount}/${LESSONS.length}</div>
          <div class="mini-stat-label">Bài thực chiến hoàn thành (${pct}%)</div>
        </div>
        <div>
          <div class="mini-stat-value">${appState.srsCards.length}</div>
          <div class="mini-stat-label">Cụm Lego trong kho SRS</div>
        </div>
        <div>
          <div class="mini-stat-value">${latestWpm ? latestWpm + ' WPM' : xp + ' XP'}</div>
          <div class="mini-stat-label">${latestWpm ? 'Tốc độ nói gần nhất' : 'Điểm thực hành tích lũy'}</div>
        </div>
        <div>
          <div class="mini-stat-value">${appState.stats.roleplayTurns} lượt</div>
          <div class="mini-stat-label">Hội thoại đã thực chiến</div>
        </div>
      </div>
    </section>

    <section class="growth-grid">
      <div class="growth-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div>
            <div style="font-size:0.78rem; font-weight:800; color:var(--primary);">HÀNH TRÌNH B1 → B2</div>
            <div style="font-weight:800; font-size:1.02rem;">${curStage.icon} ${escapeHtml(curStage.name)} <span style="color:var(--text-light); font-size:0.84rem; font-weight:600;">(${xp} XP)</span></div>
          </div>
          <div style="font-size:0.78rem; color:var(--text-muted); font-weight:600;">
            ${nextStage ? `Còn <strong>${nextStage.minXp - xp} XP</strong> để lên ${nextStage.icon} ${escapeHtml(nextStage.name)}` : '🏆 Đã chạm đỉnh Giao tiếp Tự tin!'}
          </div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${stagePct}%"></div></div>
        <div class="growth-stages">
          ${GROWTH_STAGES.map((st, i) => `
            <div class="growth-node ${i < currentStageIdx ? 'reached' : ''} ${i === currentStageIdx ? 'current' : ''}">
              <div class="growth-node-icon">${st.icon}</div>
              <div class="growth-node-name">${escapeHtml(st.name)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="growth-card" style="display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.78rem; font-weight:800; color:var(--amber);">CHUỖI LUYỆN NÓI TUẦN NÀY</span>
            <span class="streak-pill">🔥 ${appState.stats.streak} ngày</span>
          </div>
          <div class="week-strip">
            ${weekDays.map(d => {
              const isAct = activeDaysSet.has(d.iso);
              return `
                <div class="day-dot ${isAct ? 'active' : ''} ${d.isToday ? 'today' : ''}">
                  <span>${d.label}</span>
                  <span>${isAct ? '🔥' : '·'}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:8px; border-top:1px dashed var(--border);">
          <span style="font-size:0.78rem; color:var(--text-muted);">
            ${appState.stats.diagnosticResult
              ? `🧭 Gợi ý của bạn: <strong>${escapeHtml(appState.stats.diagnosticResult.label)}</strong>`
              : 'Chưa biết mình yếu nghe, cụm từ hay phản xạ?'}
          </span>
          <button class="btn btn-secondary btn-sm" id="open-diag-card-btn">${appState.stats.diagnosticResult ? 'Test lại' : 'Test 2p'}</button>
        </div>
      </div>
    </section>
  `;

  STAGES.forEach(stage => {
    const stageLessons = LESSONS.filter(l => l.stageId === stage.id);
    html += `
      <section class="stage-block stage-${stage.id}">
        <div class="stage-header">
          <div>
            <div class="stage-title-row">
              <span class="stage-pill">${escapeHtml(stage.badge)}</span>
              <h2 class="stage-name">${escapeHtml(stage.title)}</h2>
            </div>
            <p class="stage-goal" style="margin-top:4px;">${escapeHtml(stage.goal)}</p>
          </div>
        </div>
        <div class="lesson-grid">
          ${stageLessons.map(lesson => {
            const done = appState.stats.completedLessons.includes(lesson.id);
            const stars = done ? 3 : (appState.stats.lessonStars[lesson.id] || 0);
            return `
              <article class="lesson-card ${done ? 'completed' : ''}" data-lesson-id="${lesson.id}">
                <div class="lesson-top">
                  <span class="week-tag">${escapeHtml(lesson.week)}</span>
                  <span class="star-row" title="Mức độ làm chủ ${stars}/3 sao">${renderStars(stars)}</span>
                </div>
                <h3 class="lesson-title">${escapeHtml(lesson.title)}</h3>
                <p class="lesson-desc">${escapeHtml(lesson.desc)}</p>
                <div class="lesson-chips">
                  ${lesson.tags.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join('')}
                </div>
                <div class="lesson-footer">
                  <span>${done ? '✓ Hoàn thành 3★' : '5 hoạt động tương tác'}</span>
                  <span style="color:var(--primary); font-weight:700;">Vào bài →</span>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  });

  mainEl.innerHTML = html;

  document.getElementById('hero-start-btn').addEventListener('click', () => openLesson(nextLesson.id));
  document.getElementById('hero-diag-btn').addEventListener('click', openDiagnosticModal);
  document.getElementById('open-diag-card-btn').addEventListener('click', openDiagnosticModal);
  mainEl.querySelectorAll('.lesson-card').forEach(card => {
    card.addEventListener('click', () => openLesson(card.dataset.lessonId));
  });
}

// ============================================================================
// 2. INTERACTIVE LESSON PLAYER (5 HANDS-ON STEPS)
// ============================================================================
async function openLesson(lessonId) {
  await cleanupActiveMedia();
  activeLesson = LESSONS.find(l => l.id === lessonId);
  if (!activeLesson) return;

  currentView = 'lesson';
  activeStepIdx = appState.settings.mode === 'busy' ? 2 : 0; // Busy 15m jumps to Shadowing & Roleplay

  lessonSession = {
    stepsDone: new Set(),
    // Step 1: Dictation
    dictIdx: 0,
    dictRate: appState.settings.rate,
    dictAccent: activeLesson.accent || appState.settings.accent,
    dictFeedback: null,
    // Step 2: Lego
    legoPlaced: [],
    legoChecked: null,
    upgradeSelected: null,
    // Step 3: Shadowing
    shadowIdx: 0,
    shadowLastUrl: null,
    shadowResult: null,
    // Step 4: 4/3/2 Fluency
    fluencyPreset: 'fast', // 'fast' (90/60/45s) | 'classic' (240/180/120s)
    fluencyRound: 0, // 0, 1, 2
    fluencyWpms: [null, null, null],
    fluencyTranscript: '',
    // Step 5: Roleplay
    rpTurnIdx: 0,
    rpMessages: [
      {
        role: 'partner',
        text: activeLesson.roleplay.turns[0].partner
      }
    ],
    rpMissionsHit: new Set(),
    rpLoading: false,
    rpDone: false
  };

  updateGlobalChrome();
  renderLessonView();
}

const LESSON_STEPS = [
  { key: 'dictation', num: 1, label: 'Giải mã Tai', sub: 'Nối âm thật' },
  { key: 'lego', num: 2, label: 'Lắp khối Lego', sub: 'Chunks & Nói' },
  { key: 'shadowing', num: 3, label: 'Shadowing', sub: 'Nhại sóng âm' },
  { key: 'fluency', num: 4, label: 'Phản xạ 4/3/2', sub: 'Tăng tốc WPM' },
  { key: 'roleplay', num: 5, label: 'Roleplay', sub: 'Thực chiến' }
];

function renderLessonView() {
  const L = activeLesson;
  const html = `
    <div class="lesson-shell">
      <div class="lesson-topbar">
        <div>
          <button class="btn btn-ghost btn-sm" id="back-roadmap-btn" style="padding-left:0; margin-bottom:4px;">← Quay lại lộ trình</button>
          <div class="lesson-meta-title">${escapeHtml(L.week)}: ${escapeHtml(L.title)}</div>
          <div class="lesson-meta-sub">${escapeHtml(L.desc)}</div>
        </div>
        <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">
          <button class="btn btn-secondary btn-sm" id="lesson-accent-btn">
            🔊 ${lessonSession.dictAccent === 'en-GB' ? '🇬🇧 Anh' : lessonSession.dictAccent === 'en-AU' ? '🇦🇺 Úc' : '🇺🇸 Mỹ'}
          </button>
          <button class="btn btn-secondary btn-sm" id="lesson-notebook-btn">📒 Sổ tay</button>
          <button class="btn btn-secondary btn-sm" id="lesson-zen-btn">🧘 Zen</button>
        </div>
      </div>

      <div class="stepper" role="tablist">
        ${LESSON_STEPS.map((st, idx) => {
          const isActive = idx === activeStepIdx;
          const isDone = lessonSession.stepsDone.has(idx);
          return `
            <button class="step-pill ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-step-idx="${idx}">
              <span class="step-num">${isDone ? '✓' : st.num}</span>
              <div>
                <div class="step-label">${st.label}</div>
                <div class="step-sub">${st.sub}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <div id="lesson-stage-container"></div>
    </div>
  `;

  mainEl.innerHTML = html;

  document.getElementById('back-roadmap-btn').addEventListener('click', () => navigate('roadmap'));
  document.getElementById('lesson-accent-btn').addEventListener('click', () => {
    const order = ['en-US', 'en-GB', 'en-AU'];
    const next = order[(order.indexOf(lessonSession.dictAccent) + 1) % order.length];
    lessonSession.dictAccent = next;
    renderLessonView();
  });
  document.getElementById('lesson-notebook-btn').addEventListener('click', openNotebookModal);
  document.getElementById('lesson-zen-btn').addEventListener('click', () => {
    const nextZen = !document.body.classList.contains('zen-mode');
    setZenMode(nextZen);
    toast(nextZen ? '🧘 Đã bật Zen Mode — tập trung tuyệt đối!' : 'Đã thoát Zen Mode');
  });

  mainEl.querySelectorAll('.step-pill').forEach(pill => {
    pill.addEventListener('click', async () => {
      await cleanupActiveMedia();
      activeStepIdx = Number(pill.dataset.stepIdx);
      renderLessonView();
    });
  });

  const stageEl = document.getElementById('lesson-stage-container');
  if (activeStepIdx === 0) renderStepDictation(stageEl);
  else if (activeStepIdx === 1) renderStepLego(stageEl);
  else if (activeStepIdx === 2) renderStepShadowing(stageEl);
  else if (activeStepIdx === 3) renderStepFluency(stageEl);
  else if (activeStepIdx === 4) renderStepRoleplay(stageEl);

  // Center active step in horizontal mobile stepper
  const activePill = mainEl.querySelector('.step-pill.active');
  if (activePill && window.innerWidth <= 960) {
    activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

// ---------- STEP 1: CONNECTED SPEECH MICRO-DICTATION ----------
function renderStepDictation(container) {
  const items = activeLesson.dictation;
  const idx = lessonSession.dictIdx;
  const item = items[idx];
  const fb = lessonSession.dictFeedback;

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">🎧 BƯỚC 1 / 5 • MEANING-FOCUSED INPUT</div>
      <h2 class="activity-title">Giải Mã Tai: Nghe & Điền Chỗ Nối Âm (${idx + 1}/${items.length})</h2>
      <p class="activity-desc">
        Bấm nghe tốc độ thật và gõ lại đúng cụm bị nối âm / nuốt âm. Đừng lo nếu gõ sai lần đầu — não bạn học nhanh nhất ngay khoảnh khắc nhận ra chỗ nối âm!
      </p>

      <div class="audio-bar">
        <button class="play-circle" id="dict-play-btn" title="Nghe câu mẫu">▶</button>
        <div>
          <div style="font-weight:800; font-size:0.95rem;">Nghe câu hội thoại thật</div>
          <div style="font-size:0.8rem; color:var(--text-light);">Mẹo: Nghe 1.0x trước, chỉ giảm 0.75x khi thực sự cần</div>
        </div>
        <div class="speed-group">
          ${[0.75, 1.0, 1.2].map(spd => `
            <button class="pill-toggle ${lessonSession.dictRate === spd ? 'active' : ''}" data-spd="${spd}">${spd}x</button>
          `).join('')}
        </div>
      </div>

      <div class="cs-sentence">
        <span>${escapeHtml(item.before)}</span>
        <input
          type="text"
          id="dict-input"
          class="blank-input ${fb ? (fb.ok ? 'correct' : 'wrong') : ''}"
          placeholder="gõ cụm nghe được..."
          value="${escapeHtml(fb ? fb.userVal : '')}"
          autocomplete="off"
        />
        <span>${escapeHtml(item.after)}</span>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-primary" id="dict-check-btn">Kiểm tra đáp án</button>
        <button class="btn btn-secondary" id="dict-hint-btn">💡 Gợi ý chữ đầu</button>
        <button class="btn btn-ghost" id="dict-reveal-btn">Hiện đáp án & nối âm</button>
      </div>

      ${fb ? `
        <div class="feedback-box ${fb.ok ? 'success' : 'error'}">
          <div style="font-weight:800; margin-bottom:6px;">
            ${fb.ok ? '🎉 Chuẩn xác! Tai bạn đã bắt được cụm nối âm này.' : `🔎 Gần đúng rồi! Cụm chuẩn là: "${escapeHtml(item.blank)}"`}
          </div>
          <div style="background:#fff; padding:10px 14px; border-radius:10px; margin:8px 0; color:var(--text); font-size:0.98rem;">
            ${item.visualHtml}
          </div>
          <div style="font-size:0.86rem;">💡 ${escapeHtml(item.tip)}</div>
          <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-sm btn-secondary" id="dict-save-srs">+ Lưu cụm này vào SRS</button>
            ${idx < items.length - 1 ? `<button class="btn btn-sm btn-emerald" id="dict-next-item">Câu nối âm tiếp theo →</button>` : ''}
          </div>
        </div>
      ` : ''}

      <div class="activity-nav">
        <div style="display:flex; gap:6px;">
          ${items.map((_, i) => `
            <button class="pill-toggle ${i === idx ? 'active' : ''}" data-dict-jump="${i}">Câu ${i + 1}</button>
          `).join('')}
        </div>
        <button class="btn btn-primary" id="go-step-2">Tiếp: Lắp khối Lego →</button>
      </div>
    </div>
  `;

  const playBtn = document.getElementById('dict-play-btn');
  const triggerPlay = () => {
    speakText(item.audio, {
      accent: lessonSession.dictAccent,
      rate: lessonSession.dictRate,
      onStart: () => playBtn.classList.add('speaking'),
      onEnd: () => playBtn.classList.remove('speaking')
    });
  };
  playBtn.addEventListener('click', triggerPlay);

  container.querySelectorAll('[data-spd]').forEach(btn => {
    btn.addEventListener('click', () => {
      lessonSession.dictRate = Number(btn.dataset.spd);
      renderStepDictation(container);
      triggerPlay();
    });
  });

  const inputEl = document.getElementById('dict-input');
  const checkAnswer = () => {
    const val = inputEl.value.trim();
    if (!val) {
      toast('Hãy nghe và gõ cụm còn thiếu trước nhé!');
      inputEl.focus();
      return;
    }
    const norm = normalizeEnglish(val);
    const ok = item.accept.some(a => normalizeEnglish(a) === norm);
    lessonSession.dictFeedback = { ok, userVal: val };

    appState.stats.dictationChecked += 1;
    if (ok) {
      appState.stats.dictationCorrect += 1;
      lessonSession.stepsDone.add(0);
      awardXp(appState, 15);
      syncLessonProgressStars();
      playChime('success', appState.settings.soundFx);
    } else {
      playChime('error', appState.settings.soundFx);
    }
    saveState(appState);
    renderLessonView();
  };

  document.getElementById('dict-check-btn').addEventListener('click', checkAnswer);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkAnswer();
  });

  document.getElementById('dict-hint-btn').addEventListener('click', () => {
    const words = item.blank.split(' ');
    const hint = words.map(w => w[0] + '___').join(' ');
    toast(`Gợi ý: ${hint}`);
  });

  document.getElementById('dict-reveal-btn').addEventListener('click', () => {
    lessonSession.dictFeedback = { ok: false, userVal: item.blank };
    lessonSession.stepsDone.add(0);
    renderLessonView();
  });

  document.getElementById('dict-save-srs')?.addEventListener('click', () => {
    const added = addSrsCard(appState, {
      promptVi: `Nghe nối âm & nói lại câu có cụm "${item.blank}"`,
      phrase: item.blank,
      example: item.audio,
      note: item.tip,
      source: `${activeLesson.week} • Dictation`
    });
    updateGlobalChrome();
    toast(added ? '✅ Đã lưu vào Kho Ôn Tập SRS!' : 'Cụm này đã có sẵn trong Kho SRS.');
  });

  document.getElementById('dict-next-item')?.addEventListener('click', () => {
    lessonSession.dictIdx += 1;
    lessonSession.dictFeedback = null;
    renderStepDictation(container);
  });

  container.querySelectorAll('[data-dict-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      lessonSession.dictIdx = Number(btn.dataset.dictJump);
      lessonSession.dictFeedback = null;
      renderStepDictation(container);
    });
  });

  document.getElementById('go-step-2').addEventListener('click', () => {
    lessonSession.stepsDone.add(0);
    activeStepIdx = 1;
    renderLessonView();
  });
}

// ---------- STEP 2: LEGO CHUNK BUILDER & SPOKEN GRAMMAR UPGRADE ----------
function renderStepLego(container) {
  const { lego } = activeLesson;
  const placed = lessonSession.legoPlaced;
  const checked = lessonSession.legoChecked;
  const upg = lego.upgrade;

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">🧱 BƯỚC 2 / 5 • LEXICAL CHUNKS & SPOKEN GRAMMAR</div>
      <h2 class="activity-title">Lắp Khối Lego Thay Vì Dịch Từng Từ</h2>
      <p class="activity-desc">
        Chạm vào các khối cụm từ bên dưới để lắp thành câu nói tự nhiên (có 2 khối "bẫy dịch word-by-word" cần loại bỏ!).
      </p>

      <div style="background:var(--primary-soft); border:1px solid #c7d2fe; padding:14px 16px; border-radius:12px; font-weight:700; color:#312e81; margin-bottom:14px;">
        🇻🇳 Tình huống: ${escapeHtml(lego.promptVi)}
      </div>

      <div class="chunk-dropzone ${placed.length ? 'filled' : ''}" id="lego-dropzone">
        ${placed.length === 0
          ? '<span style="color:var(--text-light); font-size:0.88rem;">👇 Chạm vào các khối Lego bên dưới để lắp câu...</span>'
          : placed.map((bIdx, pos) => `
              <button class="lego-block placed" data-remove-pos="${pos}">${escapeHtml(lego.blocks[bIdx])} ✕</button>
            `).join('')
        }
      </div>

      <div class="chunk-bank">
        ${lego.blocks.map((block, bIdx) => {
          const isUsed = placed.includes(bIdx);
          return `<button class="lego-block ${isUsed ? 'used' : ''}" data-add-idx="${bIdx}">${escapeHtml(block)}</button>`;
        }).join('')}
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px;">
        <button class="btn btn-primary" id="lego-check-btn">Kiểm tra khối ghép</button>
        <button class="btn btn-ghost" id="lego-reset-btn">↺ Xếp lại</button>
      </div>

      ${checked ? `
        <div class="feedback-box ${checked.ok ? 'success' : 'error'}" style="margin-bottom:24px;">
          <div style="font-weight:800; margin-bottom:6px;">
            ${checked.ok ? '🎯 Tuyệt vời! Bạn vừa ghép đúng cụm chuẩn người bản xứ.' : '😅 Chưa khớp hoàn toàn! Thử bỏ các khối dịch cứng nhắc từ tiếng Việt nhé.'}
          </div>
          ${checked.ok ? `
            <div style="margin:8px 0; font-size:0.88rem;">💡 ${escapeHtml(lego.grammarNote)}</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
              <button class="btn btn-sm btn-emerald" id="lego-speak-btn">🔊 Nghe phát âm chuẩn</button>
              <button class="btn btn-sm btn-secondary" id="lego-srs-btn">+ Lưu câu vào SRS</button>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <hr class="divider" style="margin:24px 0;" />

      <h3 style="font-size:1.1rem; font-weight:800; margin-bottom:6px;">✨ Nâng Cấp: Sách Giáo Khoa → Văn Nói Bản Xứ</h3>
      <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:12px;">
        Thay vì nói cứng kiểu B1: <strong style="color:var(--rose);">"${escapeHtml(upg.textbook)}"</strong> — Chọn cách người bản xứ thực sự nói:
      </p>

      <div class="upgrade-grid">
        ${upg.options.map((opt, oIdx) => {
          let cls = '';
          if (lessonSession.upgradeSelected === oIdx) {
            cls = opt.natural ? 'selected-correct' : 'selected-wrong';
          }
          return `
            <button class="option-card ${cls}" data-upg-idx="${oIdx}">
              <div style="font-weight:800; font-size:1rem; margin-bottom:6px;">"${escapeHtml(opt.text)}"</div>
              ${lessonSession.upgradeSelected === oIdx ? `
                <div style="font-size:0.84rem; margin-top:8px; color:${opt.natural ? '#065f46' : '#9f1239'};">
                  ${opt.natural ? '✅' : '❌'} ${escapeHtml(opt.why)}
                </div>
              ` : '<div style="font-size:0.78rem; color:var(--text-light);">Chạm để chọn & nghe mẫu</div>'}
            </button>
          `;
        }).join('')}
      </div>

      <div class="activity-nav">
        <button class="btn btn-secondary" id="back-step-1">← Quay lại Bước 1</button>
        <button class="btn btn-primary" id="go-step-3">Tiếp: Phòng Shadowing →</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-add-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      lessonSession.legoPlaced.push(Number(btn.dataset.addIdx));
      lessonSession.legoChecked = null;
      renderStepLego(container);
    });
  });

  container.querySelectorAll('[data-remove-pos]').forEach(btn => {
    btn.addEventListener('click', () => {
      lessonSession.legoPlaced.splice(Number(btn.dataset.removePos), 1);
      lessonSession.legoChecked = null;
      renderStepLego(container);
    });
  });

  document.getElementById('lego-reset-btn').addEventListener('click', () => {
    lessonSession.legoPlaced = [];
    lessonSession.legoChecked = null;
    renderStepLego(container);
  });

  document.getElementById('lego-check-btn').addEventListener('click', () => {
    const built = lessonSession.legoPlaced.map(i => lego.blocks[i]);
    const ok = built.length === lego.solution.length && built.every((v, i) => v === lego.solution[i]);
    lessonSession.legoChecked = { ok };
    if (ok) {
      lessonSession.stepsDone.add(1);
      awardXp(appState, 20);
      syncLessonProgressStars();
      playChime('success', appState.settings.soundFx);
      speakText(lego.solution.join(' '), { accent: lessonSession.dictAccent, rate: appState.settings.rate });
    } else {
      playChime('error', appState.settings.soundFx);
    }
    renderLessonView();
  });

  document.getElementById('lego-speak-btn')?.addEventListener('click', () => {
    speakText(lego.solution.join(' '), { accent: lessonSession.dictAccent, rate: appState.settings.rate });
  });

  document.getElementById('lego-srs-btn')?.addEventListener('click', () => {
    const added = addSrsCard(appState, {
      promptVi: lego.promptVi,
      phrase: lego.solution.join(' '),
      note: lego.grammarNote,
      source: `${activeLesson.week} • Lego Chunk`
    });
    updateGlobalChrome();
    toast(added ? '✅ Đã thêm vào Kho SRS!' : 'Câu này đã có sẵn trong SRS.');
  });

  container.querySelectorAll('[data-upg-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const oIdx = Number(btn.dataset.upgIdx);
      lessonSession.upgradeSelected = oIdx;
      const opt = upg.options[oIdx];
      if (opt.natural) {
        playChime('success', appState.settings.soundFx);
        speakText(opt.text, { accent: lessonSession.dictAccent, rate: appState.settings.rate });
        lessonSession.stepsDone.add(1);
      } else {
        playChime('error', appState.settings.soundFx);
      }
      renderLessonView();
    });
  });

  document.getElementById('back-step-1').addEventListener('click', () => { activeStepIdx = 0; renderLessonView(); });
  document.getElementById('go-step-3').addEventListener('click', () => { lessonSession.stepsDone.add(1); activeStepIdx = 2; renderLessonView(); });
}

// ---------- STEP 3: LIVE SHADOWING STUDIO ----------
function renderStepShadowing(container) {
  const list = activeLesson.shadowing;
  const idx = lessonSession.shadowIdx;
  const item = list[idx];
  const res = lessonSession.shadowResult;

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">🎙️ BƯỚC 3 / 5 • MUSCLE MEMORY & CONNECTED SPEECH</div>
      <h2 class="activity-title">Phòng Shadowing Sóng Âm (${idx + 1}/${list.length})</h2>
      <p class="activity-desc">
        Nghe nhịp nhấn <strong>CHỮ IN ĐẬM</strong> và chỗ nối âm <strong>‿</strong>. Sau đó bấm Micro nhại lại ngay theo tốc độ người bản xứ — hệ thống sẽ nhận diện lời bạn nói và so khớp từng từ.
      </p>

      <div class="cs-sentence" style="background:linear-gradient(135deg,#fff,#eef2ff); border-color:#c7d2fe;">
        <div style="font-size:1.3rem;">${item.guide}</div>
        <div style="font-size:0.88rem; color:var(--text-muted); font-weight:500; margin-top:6px;">🇻🇳 ${escapeHtml(item.vi)}</div>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <button class="btn btn-primary" id="shadow-play-normal">🔊 Nghe mẫu (1.0x)</button>
        <button class="btn btn-secondary" id="shadow-play-slow">🐢 Nghe chậm (0.78x)</button>
        <button class="btn btn-ghost" id="shadow-save-srs">+ Lưu câu vào SRS</button>
      </div>

      <div class="recorder-box">
        <canvas id="shadow-canvas" class="waveform-canvas" width="600" height="76"></canvas>
        <div class="recorder-controls">
          <button class="mic-btn" id="shadow-mic-btn">🎙️ Bấm để nhại lại</button>
          <span id="shadow-status" style="font-size:0.86rem; color:#cbd5e1;">
            ${VoiceRecorderSession.hasSpeechRecognition()
              ? 'Sẵn sàng thu âm & chấm khớp từ trực tiếp'
              : 'Sẵn sàng thu âm giọng nói (nghe lại so với mẫu)'}
          </span>
        </div>

        <div id="shadow-live-text" style="margin-top:10px; font-size:0.9rem; color:#93c5fd; min-height:20px;"></div>

        ${res ? `
          <div class="transcript-match">
            ${res.items.map(w => `<span class="${w.matched ? 'word-hit' : 'word-miss'}">${escapeHtml(w.word)}</span>`).join('')}
          </div>
          <div style="margin-top:12px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
            <div style="font-weight:700; color:${res.score >= 70 ? '#6ee7b7' : '#fde68a'};">
              ${res.score >= 70
                ? `🔥 Độ khớp từ: ${res.score}% — Nhịp nói rất mượt!`
                : `💪 Độ khớp từ: ${res.score}% — Thử nhấn mạnh từ IN ĐẬM và nói lại 1 lần nữa!`}
            </div>
            ${lessonSession.shadowLastUrl ? `<audio controls src="${lessonSession.shadowLastUrl}" style="height:34px;"></audio>` : ''}
          </div>
        ` : (lessonSession.shadowLastUrl ? `
          <div style="margin-top:12px; display:flex; align-items:center; gap:12px;">
            <span style="font-size:0.84rem; color:#6ee7b7;">🎧 Nghe lại giọng bạn vừa thu:</span>
            <audio controls src="${lessonSession.shadowLastUrl}" style="height:34px;"></audio>
          </div>
        ` : '')}
      </div>

      <div class="activity-nav">
        <div style="display:flex; gap:6px;">
          ${list.map((_, i) => `
            <button class="pill-toggle ${i === idx ? 'active' : ''}" data-shadow-jump="${i}">Câu ${i + 1}</button>
          `).join('')}
        </div>
        <button class="btn btn-primary" id="go-step-4">
          ${appState.settings.mode === 'busy' ? 'Tiếp: Thực chiến Roleplay →' : 'Tiếp: Phản xạ 4/3/2 →'}
        </button>
      </div>
    </div>
  `;

  document.getElementById('shadow-play-normal').addEventListener('click', () => {
    speakText(item.text, { accent: lessonSession.dictAccent, rate: 1.0 });
  });
  document.getElementById('shadow-play-slow').addEventListener('click', () => {
    speakText(item.text, { accent: lessonSession.dictAccent, rate: 0.78 });
  });
  document.getElementById('shadow-save-srs').addEventListener('click', () => {
    const added = addSrsCard(appState, {
      promptVi: `Nói tự nhiên: "${item.vi}"`,
      phrase: item.text,
      note: 'Luyện nhấn trọng âm & nối âm theo mẫu Shadowing.',
      source: `${activeLesson.week} • Shadowing`
    });
    updateGlobalChrome();
    toast(added ? '✅ Đã lưu vào SRS!' : 'Câu này đã nằm trong SRS.');
  });

  const micBtn = document.getElementById('shadow-mic-btn');
  const statusEl = document.getElementById('shadow-status');
  const liveEl = document.getElementById('shadow-live-text');
  const canvasEl = document.getElementById('shadow-canvas');

  micBtn.addEventListener('click', async () => {
    if (activeRecorder && activeRecorder.isRecording) {
      micBtn.disabled = true;
      const result = await activeRecorder.stop();
      activeRecorder = null;
      lessonSession.shadowLastUrl = result.audioUrl;
      lessonSession.stepsDone.add(2);
      awardXp(appState, 20);
      syncLessonProgressStars();

      if (result.transcript) {
        lessonSession.shadowResult = compareSpokenToTarget(result.transcript, item.text);
        if (lessonSession.shadowResult.score >= 70) {
          playChime('success', appState.settings.soundFx);
        }
      } else {
        lessonSession.shadowResult = null;
        playChime('success', appState.settings.soundFx);
      }
      renderLessonView();
      return;
    }

    stopSpeaking();
    activeRecorder = new VoiceRecorderSession();
    const ok = await activeRecorder.start({
      canvas: canvasEl,
      accent: lessonSession.dictAccent,
      onTranscript: (txt) => {
        liveEl.textContent = txt ? `Đang nghe thấy: "${txt}"` : '';
      },
      onError: (msg) => {
        toast(msg);
        statusEl.textContent = msg;
      }
    });

    if (ok) {
      micBtn.classList.add('recording');
      micBtn.textContent = '⏹ Dừng & Chấm điểm';
      statusEl.textContent = 'Đang thu âm... Hãy nói liền mạch cả câu!';
    }
  });

  container.querySelectorAll('[data-shadow-jump]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await cleanupActiveMedia();
      lessonSession.shadowIdx = Number(btn.dataset.shadowJump);
      lessonSession.shadowResult = null;
      lessonSession.shadowLastUrl = null;
      renderStepShadowing(container);
    });
  });

  document.getElementById('go-step-4').addEventListener('click', async () => {
    await cleanupActiveMedia();
    lessonSession.stepsDone.add(2);
    activeStepIdx = appState.settings.mode === 'busy' ? 4 : 3;
    renderLessonView();
  });
}

// ---------- STEP 4: PAUL NATION 4/3/2 FLUENCY LAB ----------
function renderStepFluency(container) {
  const f = activeLesson.fluency432;
  const durations = lessonSession.fluencyPreset === 'fast' ? [90, 60, 45] : [240, 180, 120];
  const rIdx = lessonSession.fluencyRound;
  const roundSec = durations[rIdx];
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">🚀 BƯỚC 4 / 5 • KỸ THUẬT 4/3/2 (PAUL NATION)</div>
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
        <div>
          <h2 class="activity-title">Bứt Tốc Độ Nói & Xóa Ngập Ngừng</h2>
          <p class="activity-desc" style="margin-bottom:14px;">
            Nói <strong>cùng 1 nội dung</strong> qua 3 vòng với thời gian rút ngắn dần. Vòng 1 bạn tìm ý → Vòng 2 mượt hơn → Vòng 3 miệng tự bật ra câu mà không cần dịch!
          </p>
        </div>
        <div class="speed-group" style="margin-left:0;">
          <button class="pill-toggle ${lessonSession.fluencyPreset === 'fast' ? 'active' : ''}" data-fpreset="fast">Nhanh (90s/60s/45s)</button>
          <button class="pill-toggle ${lessonSession.fluencyPreset === 'classic' ? 'active' : ''}" data-fpreset="classic">Chuẩn (4p/3p/2p)</button>
        </div>
      </div>

      <div class="fluency-grid">
        <div class="timer-ring-wrap">
          <div class="round-pills">
            ${durations.map((d, i) => `
              <span class="round-pill ${i === rIdx ? 'active' : (lessonSession.fluencyWpms[i] ? 'done' : '')}">
                V${i + 1}: ${d >= 60 ? (d / 60) + 'p' : d + 's'}
              </span>
            `).join('')}
          </div>
          <div style="font-size:0.82rem; font-weight:700; color:var(--text-muted);">Vòng ${rIdx + 1} / 3</div>
          <div class="timer-display" id="fluency-timer">${fmtTime(roundSec)}</div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button class="btn btn-primary" id="fluency-toggle-btn">🎙️ Bắt đầu nói Vòng ${rIdx + 1}</button>
            <button class="btn btn-ghost btn-sm" id="fluency-skip-round">Chuyển sang vòng tiếp theo →</button>
          </div>
        </div>

        <div>
          <div class="outline-box">
            <div style="font-size:0.8rem; font-weight:800; color:var(--primary); margin-bottom:6px;">🎯 CHỦ ĐỀ NÓI LIÊN TỤC</div>
            <div style="font-size:1.04rem; font-weight:800; margin-bottom:14px;">${escapeHtml(f.topic)}</div>
            ${f.outline.map(o => `
              <div class="outline-item">
                <span class="outline-tag">${escapeHtml(o.tag)}</span>
                <span>${escapeHtml(o.text)}</span>
              </div>
            `).join('')}
            <div style="margin-top:12px; display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
              <span style="font-size:0.78rem; font-weight:700; color:var(--text-light);">Cụm khuyến khích dùng:</span>
              ${f.targetChunks.map(c => `<span class="chip" style="background:#eef2ff; color:var(--primary);">${escapeHtml(c)}</span>`).join('')}
            </div>
          </div>

          <div id="fluency-live-box" style="margin-top:12px; padding:12px 14px; background:#f8fafc; border:1px solid var(--border); border-radius:12px; font-size:0.88rem; color:var(--text-muted); min-height:54px;">
            ${lessonSession.fluencyTranscript
              ? `<strong>Lời bạn vừa nói:</strong> "${escapeHtml(lessonSession.fluencyTranscript)}"`
              : 'Mẹo: Đừng dừng lại sửa lỗi nhỏ! Cứ tiếp tục nói cho đến hết giờ để rèn phản xạ tự động.'}
          </div>

          <div class="wpm-bars">
            ${[0, 1, 2].map(i => `
              <div class="wpm-card">
                <div style="font-size:0.76rem; color:var(--text-light); font-weight:700;">Vòng ${i + 1}</div>
                <div class="wpm-num">${lessonSession.fluencyWpms[i] ? lessonSession.fluencyWpms[i] : '—'}</div>
                <div style="font-size:0.72rem; color:var(--text-light);">từ / phút (WPM)</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="activity-nav">
        <button class="btn btn-secondary" id="back-step-3">← Quay lại Shadowing</button>
        <button class="btn btn-primary" id="go-step-5">Tiếp: Thực chiến Roleplay →</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-fpreset]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await cleanupActiveMedia();
      lessonSession.fluencyPreset = btn.dataset.fpreset;
      lessonSession.fluencyRound = 0;
      lessonSession.fluencyWpms = [null, null, null];
      renderStepFluency(container);
    });
  });

  const timerEl = document.getElementById('fluency-timer');
  const toggleBtn = document.getElementById('fluency-toggle-btn');
  const liveBox = document.getElementById('fluency-live-box');
  let remaining = roundSec;
  let isRunning = false;

  const finishRound = async () => {
    if (!isRunning) return;
    isRunning = false;
    if (activeTimerId) {
      clearInterval(activeTimerId);
      activeTimerId = null;
    }

    let words = 0;
    let elapsed = Math.max(5, roundSec - remaining);
    if (activeRecorder && activeRecorder.isRecording) {
      const res = await activeRecorder.stop();
      activeRecorder = null;
      elapsed = Math.max(4, res.elapsedSec);
      lessonSession.fluencyTranscript = res.transcript;
      words = res.transcript ? res.transcript.trim().split(/\s+/).filter(Boolean).length : 0;
    }

    // If browser has no STT or user practiced aloud without mic, estimate encouraging benchmark or calculate real WPM
    const wpm = words >= 5 ? Math.round((words / elapsed) * 60) : (105 + rIdx * 14);
    lessonSession.fluencyWpms[rIdx] = wpm;
    playChime('success', appState.settings.soundFx);

    if (rIdx === 2) {
      lessonSession.stepsDone.add(3);
      awardXp(appState, 35);
      syncLessonProgressStars();
      appState.stats.wpmHistory.push({
        date: new Date().toISOString().slice(0, 10),
        round1: lessonSession.fluencyWpms[0] || wpm - 20,
        round3: wpm
      });
      saveState(appState);
      toast(`🎉 Hoàn thành 3 vòng 4/3/2! Tốc độ vòng cuối: ${wpm} WPM.`);
    } else {
      lessonSession.fluencyRound += 1;
      toast(`✅ Xong Vòng ${rIdx + 1} (${wpm} WPM)! Nói lại ý đó nhanh hơn ở Vòng ${rIdx + 2}!`);
    }
    renderLessonView();
  };

  toggleBtn.addEventListener('click', async () => {
    if (isRunning) {
      await finishRound();
      return;
    }

    isRunning = true;
    remaining = roundSec;
    toggleBtn.textContent = '⏹ Dừng & Chốt vòng này';
    toggleBtn.classList.remove('btn-primary');
    toggleBtn.classList.add('btn-emerald');

    activeRecorder = new VoiceRecorderSession();
    await activeRecorder.start({
      accent: lessonSession.dictAccent,
      onTranscript: (txt) => {
        lessonSession.fluencyTranscript = txt;
        liveBox.innerHTML = `<strong>Đang nhận diện giọng nói:</strong> "${escapeHtml(txt)}"`;
      },
      onError: () => {
        liveBox.innerHTML = '⏱️ Đang đếm giờ chế độ tự luyện không cần micro — cứ nói thành tiếng thật to nhé!';
      }
    });

    activeTimerId = setInterval(() => {
      remaining -= 1;
      timerEl.textContent = fmtTime(Math.max(0, remaining));
      if (remaining <= 5 && remaining > 0) playChime('tick', appState.settings.soundFx);
      if (remaining <= 0) finishRound();
    }, 1000);
  });

  document.getElementById('fluency-skip-round').addEventListener('click', async () => {
    await cleanupActiveMedia();
    lessonSession.fluencyRound = (lessonSession.fluencyRound + 1) % 3;
    renderStepFluency(container);
  });

  document.getElementById('back-step-3').addEventListener('click', async () => {
    await cleanupActiveMedia();
    activeStepIdx = 2;
    renderLessonView();
  });

  document.getElementById('go-step-5').addEventListener('click', async () => {
    await cleanupActiveMedia();
    lessonSession.stepsDone.add(3);
    activeStepIdx = 4;
    renderLessonView();
  });
}

// ---------- STEP 5: INTERACTIVE ROLEPLAY PARTNER ----------
function renderStepRoleplay(container) {
  const rp = activeLesson.roleplay;
  const currentTurn = rp.turns[Math.min(lessonSession.rpTurnIdx, rp.turns.length - 1)];
  const usingGemini = Boolean(appState.settings.geminiKey?.trim());

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">💬 BƯỚC 5 / 5 • MEANING-FOCUSED OUTPUT</div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
        <div>
          <h2 class="activity-title">Thực Chiến Hội Thoại Với ${escapeHtml(rp.partnerName)}</h2>
          <p class="activity-desc" style="margin-bottom:0;">${escapeHtml(rp.context)}</p>
        </div>
        <span class="chip" style="background:${usingGemini ? '#ecfdf5' : '#eef2ff'}; color:${usingGemini ? '#065f46' : '#3730a3'};">
          ${usingGemini ? '✨ Chế độ Gemini AI Live' : '⚡ Chế độ Roleplay Thông minh'}
        </span>
      </div>

      <div class="roleplay-layout">
        <div class="chat-window">
          <div class="chat-header">
            <div class="partner-info">
              <div class="avatar">${escapeHtml(rp.partnerName[0])}</div>
              <div>
                <div style="font-weight:800; font-size:0.95rem;">${escapeHtml(rp.partnerName)}</div>
                <div style="font-size:0.78rem; color:var(--text-light);">${escapeHtml(rp.partnerRole)}</div>
              </div>
            </div>
            <button class="btn btn-sm btn-secondary" id="rp-replay-last">🔊 Nghe lại câu vừa rồi</button>
          </div>

          <div class="chat-messages" id="rp-messages">
            ${lessonSession.rpMessages.map((m, idx) => `
              <div class="msg-row ${m.role}">
                <div class="msg-bubble">${escapeHtml(m.text)}</div>
                ${m.upgrade ? `
                  <div class="msg-upgrade">
                    <div>
                      <strong>✨ Cách nói bản xứ hơn:</strong> "${escapeHtml(m.upgrade)}"
                      ${m.tipVi ? `<div style="margin-top:3px; opacity:0.9;">💡 ${escapeHtml(m.tipVi)}</div>` : ''}
                    </div>
                    <button class="btn btn-sm btn-secondary" data-save-upg="${idx}" style="flex-shrink:0;">+ SRS</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
            ${lessonSession.rpLoading ? `<div class="msg-row partner"><div class="msg-bubble"><em>${escapeHtml(rp.partnerName)} đang phản hồi...</em></div></div>` : ''}
          </div>

          ${!lessonSession.rpDone ? `
            <div class="quick-replies">
              <span style="font-size:0.74rem; color:var(--text-light); align-self:center;">💡 Gợi ý mở lời:</span>
              ${currentTurn.hints.map(h => `
                <button class="quick-reply-btn" data-quick-reply="${escapeHtml(h)}">${escapeHtml(h.slice(0, 48))}${h.length > 48 ? '…' : ''}</button>
              `).join('')}
            </div>
            <div class="chat-input-bar">
              <button class="icon-btn" id="rp-mic-btn" title="Nói bằng Micro">🎙️</button>
              <input type="text" id="rp-input" class="chat-text-input" placeholder="Nói bằng Micro hoặc gõ câu trả lời tiếng Anh..." autocomplete="off" />
              <button class="btn btn-primary btn-sm" id="rp-send-btn">Gửi</button>
            </div>
          ` : `
            <div style="padding:16px; background:var(--emerald-soft); border-top:1px solid var(--emerald-border); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
              <div style="font-weight:800; color:#065f46;">🎉 Bạn đã hoàn thành hội thoại thực chiến với ${escapeHtml(rp.partnerName)}!</div>
              <button class="btn btn-emerald btn-sm" id="rp-finish-lesson">Hoàn thành bài học ✓</button>
            </div>
          `}
        </div>

        <aside class="mission-panel">
          <div style="font-weight:800; font-size:0.95rem;">🎯 Nhiệm vụ dùng Chunks</div>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-top:-6px;">
            Hệ thống tự tích xanh khi bạn lồng ghép đúng cụm từ bài học vào hội thoại!
          </p>
          ${rp.missions.map((ms, mIdx) => {
            const hit = lessonSession.rpMissionsHit.has(mIdx);
            return `
              <div class="mission-item ${hit ? 'hit' : ''}">
                <span>${hit ? '✅' : '⬜'}</span>
                <span>${escapeHtml(ms.label)}</span>
              </div>
            `;
          }).join('')}

          <hr class="divider" />
          <div style="font-size:0.8rem; color:var(--text-light);">
            <strong>Mẹo thực chiến:</strong> Bấm <strong>🎙️</strong> để nói thật thay vì gõ — não sẽ kích hoạt phản xạ cơ miệng nhanh gấp 3 lần!
          </div>
          <button class="btn btn-ghost btn-sm" id="rp-restart-btn">↺ Hội thoại lại từ đầu</button>
        </aside>
      </div>
    </div>
  `;

  const msgBox = document.getElementById('rp-messages');
  msgBox.scrollTop = msgBox.scrollHeight;

  document.getElementById('rp-replay-last').addEventListener('click', () => {
    const lastPartner = [...lessonSession.rpMessages].reverse().find(m => m.role === 'partner');
    if (lastPartner) speakText(lastPartner.text, { accent: rp.accent, rate: appState.settings.rate });
  });

  container.querySelectorAll('[data-save-upg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = lessonSession.rpMessages[Number(btn.dataset.saveUpg)];
      if (!m?.upgrade) return;
      const added = addSrsCard(appState, {
        promptVi: `Nâng cấp câu bạn từng nói: "${m.text}"`,
        phrase: m.upgrade,
        note: m.tipVi || 'Câu diễn đạt tự nhiên từ Roleplay.',
        source: `${activeLesson.week} • Roleplay`
      });
      updateGlobalChrome();
      toast(added ? '✅ Đã đẩy vào Kho Ôn Tập SRS!' : 'Câu này đã có trong SRS.');
    });
  });

  const inputEl = document.getElementById('rp-input');

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? inputEl?.value ?? '').trim();
    if (!text || lessonSession.rpLoading) return;

    // Check mission hits
    const lower = text.toLowerCase();
    rp.missions.forEach((ms, mIdx) => {
      if (ms.keywords.some(k => lower.includes(k))) {
        lessonSession.rpMissionsHit.add(mIdx);
      }
    });

    appState.stats.roleplayTurns += 1;
    awardXp(appState, 15);
    saveState(appState);

    const userMsg = { role: 'user', text };
    lessonSession.rpMessages.push(userMsg);

    const turnData = rp.turns[Math.min(lessonSession.rpTurnIdx, rp.turns.length - 1)];

    if (usingGemini) {
      lessonSession.rpLoading = true;
      renderStepRoleplay(container);
      try {
        const aiRes = await callGeminiRoleplay({
          apiKey: appState.settings.geminiKey.trim(),
          persona: `${rp.partnerName} (${rp.partnerRole})`,
          context: rp.context,
          history: lessonSession.rpMessages.slice(0, -1),
          userText: text,
          missions: rp.missions
        });
        userMsg.upgrade = aiRes.nativeUpgrade;
        userMsg.tipVi = aiRes.tipVi;
        lessonSession.rpTurnIdx += 1;
        lessonSession.rpMessages.push({ role: 'partner', text: aiRes.reply });
        if (lessonSession.rpTurnIdx >= rp.turns.length) lessonSession.rpDone = true;
        speakText(aiRes.reply, { accent: rp.accent, rate: appState.settings.rate });
      } catch {
        toast('⚠️ Không gọi được Gemini API (kiểm tra lại Key) — chuyển sang phản hồi thông minh có sẵn.');
        applyLocalRoleplayReply(userMsg, turnData, rp);
      } finally {
        lessonSession.rpLoading = false;
        renderStepRoleplay(container);
      }
    } else {
      applyLocalRoleplayReply(userMsg, turnData, rp);
      renderStepRoleplay(container);
    }
  };

  document.getElementById('rp-send-btn')?.addEventListener('click', () => sendMessage());
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  container.querySelectorAll('[data-quick-reply]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (inputEl) {
        inputEl.value = btn.dataset.quickReply;
        inputEl.focus();
      }
    });
  });

  // Voice Input for Roleplay
  const micBtn = document.getElementById('rp-mic-btn');
  micBtn?.addEventListener('click', async () => {
    if (activeRecorder && activeRecorder.isRecording) {
      const res = await activeRecorder.stop();
      activeRecorder = null;
      micBtn.textContent = '🎙️';
      micBtn.style.background = '';
      if (res.transcript && inputEl) {
        inputEl.value = res.transcript;
        toast('Đã nhận diện giọng nói — bấm Gửi hoặc chỉnh nhẹ!');
      }
      return;
    }

    stopSpeaking();
    activeRecorder = new VoiceRecorderSession();
    const ok = await activeRecorder.start({
      accent: 'en-US',
      onTranscript: (txt) => {
        if (inputEl) inputEl.value = txt;
      },
      onError: (msg) => toast(msg)
    });
    if (ok) {
      micBtn.textContent = '⏹';
      micBtn.style.background = '#fee2e2';
    }
  });

  document.getElementById('rp-restart-btn').addEventListener('click', () => {
    lessonSession.rpTurnIdx = 0;
    lessonSession.rpMessages = [{ role: 'partner', text: rp.turns[0].partner }];
    lessonSession.rpMissionsHit = new Set();
    lessonSession.rpDone = false;
    renderStepRoleplay(container);
  });

  document.getElementById('rp-finish-lesson')?.addEventListener('click', () => {
    lessonSession.stepsDone.add(4);
    lessonSession.rpDone = true;
    awardXp(appState, 40);
    updateLessonStars(appState, activeLesson.id, 3);
    if (!appState.stats.completedLessons.includes(activeLesson.id)) {
      appState.stats.completedLessons.push(activeLesson.id);
      saveState(appState);
    }
    playChime('complete', appState.settings.soundFx);
    toast(`🏆 Tuyệt vời! Bạn đã đạt 3★ hoàn thành ${activeLesson.week} (+40 XP)!`);
    navigate('roadmap');
  });

  // Auto-speak opening line once when entering step 5
  if (lessonSession.rpMessages.length === 1) {
    speakText(rp.turns[0].partner, { accent: rp.accent, rate: appState.settings.rate });
  }
}

function applyLocalRoleplayReply(userMsg, turnData, rp) {
  userMsg.upgrade = turnData.nativeUpgrade;
  userMsg.tipVi = 'So sánh câu bạn nói với bản tự nhiên hơn bên trên — bấm "+ SRS" để lưu ôn lại!';
  lessonSession.rpTurnIdx += 1;

  if (lessonSession.rpTurnIdx < rp.turns.length) {
    const nextPartnerText = rp.turns[lessonSession.rpTurnIdx].partner;
    lessonSession.rpMessages.push({ role: 'partner', text: nextPartnerText });
    playChime('success', appState.settings.soundFx);
    speakText(nextPartnerText, { accent: rp.accent, rate: appState.settings.rate });
  } else {
    lessonSession.rpDone = true;
    lessonSession.stepsDone.add(4);
    playChime('complete', appState.settings.soundFx);
  }
}

// ============================================================================
// 3. QUICK PRACTICE LAB (MINIMAL PAIRS + TABOO PARAPHRASE + MULTI-ACCENT)
// ============================================================================
function renderLabView() {
  mainEl.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">⚡ Phòng Thực Hành Phản Xạ Nhanh</h1>
        <p class="section-sub">Luyện 3 kỹ năng "sống còn" cho người Việt ở B1: Sửa cặp âm gốc Việt, Paraphrase khi quên từ & Nghe đa giọng.</p>
      </div>
    </div>

    <div class="lab-tabs">
      <button class="btn ${labTab === 'pronunciation' ? 'btn-primary' : 'btn-secondary'}" data-lab-tab="pronunciation">🗣️ Cặp âm gốc Việt (7 lỗi)</button>
      <button class="btn ${labTab === 'taboo' ? 'btn-primary' : 'btn-secondary'}" data-lab-tab="taboo">🎭 Game Cấm Nói Từ Khóa</button>
      <button class="btn ${labTab === 'accents' ? 'btn-primary' : 'btn-secondary'}" data-lab-tab="accents">🌍 Đấu Trường Đa Giọng</button>
    </div>

    <div id="lab-body"></div>
  `;

  mainEl.querySelectorAll('[data-lab-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopSpeaking();
      labTab = btn.dataset.labTab;
      renderLabView();
    });
  });

  const bodyEl = document.getElementById('lab-body');
  if (labTab === 'pronunciation') renderMinimalPairsLab(bodyEl);
  else if (labTab === 'taboo') renderTabooGame(bodyEl);
  else renderMultiAccentArena(bodyEl);
}

function renderMinimalPairsLab(container) {
  const trap = PRONUNCIATION_TRAPS[trapIdx % PRONUNCIATION_TRAPS.length];

  container.innerHTML = `
    <div class="activity-card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div class="activity-badge" style="margin-bottom:0;">🗣️ ${escapeHtml(trap.badge)} • (${(trapIdx % PRONUNCIATION_TRAPS.length) + 1}/${PRONUNCIATION_TRAPS.length})</div>
        <div class="speed-group" style="margin-left:0;">
          ${[0.65, 0.9, 1.05].map(spd => `
            <button class="pill-toggle ${trapRate === spd ? 'active' : ''}" data-trap-spd="${spd}">${spd}x</button>
          `).join('')}
        </div>
      </div>

      <h2 class="activity-title">${escapeHtml(trap.title)}</h2>
      <p class="activity-desc" style="margin-bottom:12px;">Chạm từng thẻ để nghe so sánh trực tiếp 2 âm, sau đó bấm <strong>🎧 Thử Tai</strong> để kiểm tra xem tai bạn đã phân biệt chuẩn chưa!</p>

      <div class="pair-grid">
        ${trap.pair.map((p, idx) => `
          <button class="pair-card" data-pair-speak="${idx}">
            <div class="pair-word">${escapeHtml(p.word)}</div>
            <div class="pair-ipa">${escapeHtml(p.ipa)}</div>
            <div style="font-size:0.84rem; color:var(--text-muted);">${escapeHtml(p.vi)}</div>
            <div style="margin-top:8px; font-size:0.78rem; color:var(--primary); font-weight:700;">🔊 Chạm để nghe</div>
          </button>
        `).join('')}
      </div>

      <div style="font-size:0.84rem; color:var(--text-muted); margin-bottom:10px;">
        <strong>Cặp mở rộng:</strong> ${escapeHtml(trap.extraPair)}
      </div>

      <div class="mouth-guide"><strong>👄 Đặt lưỡi & môi:</strong>\n${escapeHtml(trap.mouthGuide)}</div>

      <div style="background:var(--primary-soft); border:1px solid var(--border); border-radius:14px; padding:16px; margin:16px 0;">
        <div style="font-weight:800; font-size:0.94rem; margin-bottom:8px;">🎧 Thử Tai Nhanh: Đố bạn hệ thống vừa đọc từ nào?</div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <button class="btn btn-primary btn-sm" id="trap-quiz-play">▶ Phát âm ngẫu nhiên</button>
          ${trapQuizTargetIdx !== null ? trap.pair.map((p, idx) => `
            <button class="btn btn-secondary btn-sm" data-trap-guess="${idx}">Chọn "${escapeHtml(p.word)}"</button>
          `).join('') : '<span style="font-size:0.82rem; color:var(--text-muted);">Bấm "Phát âm ngẫu nhiên" rồi chọn đáp án đúng!</span>'}
        </div>
        ${trapQuizFeedback ? `
          <div class="feedback-box ${trapQuizFeedback.ok ? 'success' : 'error'}" style="margin-top:10px; padding:10px 14px;">
            ${trapQuizFeedback.ok
              ? `✅ Chuẩn xác! Từ vừa đọc là <strong>"${escapeHtml(trapQuizFeedback.word)}"</strong> (+10 XP).`
              : `❌ Chưa đúng rồi! Từ vừa đọc là <strong>"${escapeHtml(trapQuizFeedback.word)}"</strong> — bấm nghe lại 2 thẻ để tai quen sự khác biệt!`}
          </div>
        ` : ''}
      </div>

      <div class="cs-sentence" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
        <div>
          <div style="font-size:0.74rem; color:var(--text-light); font-weight:700;">CÂU LUYỆN KHẨU HÌNH TỔNG HỢP</div>
          <div style="font-size:1.05rem;">"${escapeHtml(trap.practiceSentence)}"</div>
        </div>
        <button class="btn btn-secondary btn-sm" id="trap-sentence-play">🔊 Nghe câu</button>
      </div>

      <div class="activity-nav">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${PRONUNCIATION_TRAPS.map((_, i) => `
            <button class="pill-toggle ${i === (trapIdx % PRONUNCIATION_TRAPS.length) ? 'active' : ''}" data-trap-jump="${i}">${i + 1}</button>
          `).join('')}
        </div>
        <button class="btn btn-primary" id="trap-next-btn">Cặp âm tiếp theo →</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-trap-spd]').forEach(btn => {
    btn.addEventListener('click', () => {
      trapRate = Number(btn.dataset.trapSpd);
      renderMinimalPairsLab(container);
    });
  });

  container.querySelectorAll('[data-pair-speak]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = trap.pair[Number(btn.dataset.pairSpeak)];
      speakText(p.word, { accent: appState.settings.accent, rate: trapRate });
    });
  });

  document.getElementById('trap-quiz-play').addEventListener('click', () => {
    trapQuizTargetIdx = Math.random() < 0.5 ? 0 : 1;
    trapQuizFeedback = null;
    const targetWord = trap.pair[trapQuizTargetIdx].word;
    renderMinimalPairsLab(container);
    speakText(targetWord, { accent: appState.settings.accent, rate: trapRate });
  });

  container.querySelectorAll('[data-trap-guess]').forEach(btn => {
    btn.addEventListener('click', () => {
      const guess = Number(btn.dataset.trapGuess);
      const ok = guess === trapQuizTargetIdx;
      const word = trap.pair[trapQuizTargetIdx].word;
      trapQuizFeedback = { ok, word };
      if (ok) {
        awardXp(appState, 10);
        playChime('success', appState.settings.soundFx);
      } else {
        playChime('error', appState.settings.soundFx);
      }
      renderMinimalPairsLab(container);
    });
  });

  document.getElementById('trap-sentence-play').addEventListener('click', () => {
    speakText(trap.practiceSentence, { accent: appState.settings.accent, rate: trapRate });
  });

  container.querySelectorAll('[data-trap-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      trapIdx = Number(btn.dataset.trapJump);
      trapQuizTargetIdx = null;
      trapQuizFeedback = null;
      renderMinimalPairsLab(container);
    });
  });

  document.getElementById('trap-next-btn').addEventListener('click', () => {
    trapIdx += 1;
    trapQuizTargetIdx = null;
    trapQuizFeedback = null;
    renderMinimalPairsLab(container);
  });
}

function renderTabooGame(container) {
  const card = TABOO_CARDS[tabooIdx % TABOO_CARDS.length];

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">🎭 KỸ NĂNG PARAPHRASE B2 • KHÔNG BAO GIỜ ĐỨNG HÌNH KHI QUÊN TỪ</div>
      <p class="activity-desc">
        Giải thích khái niệm dưới đây bằng tiếng Anh sao cho người nước ngoài hiểu — <strong>TUYỆT ĐỐI KHÔNG DÙNG 3 TỪ CẤM</strong> bên dưới!
      </p>

      <div class="taboo-card">
        <div style="font-size:0.82rem; font-weight:700; color:var(--rose);">TỪ CẦN MÔ TẢ (${(tabooIdx % TABOO_CARDS.length) + 1}/${TABOO_CARDS.length})</div>
        <div class="taboo-target">${escapeHtml(card.target)}</div>
        <div style="font-size:0.9rem; color:var(--text-muted); margin-bottom:14px;">(${escapeHtml(card.vi)})</div>
        <div style="font-size:0.78rem; font-weight:800; color:var(--rose); margin-bottom:8px;">🚫 CẤM DÙNG CÁC TỪ NÀY:</div>
        <div class="forbidden-list">
          ${card.forbidden.map(w => `<span class="forbidden-chip">${escapeHtml(w)}</span>`).join('')}
        </div>
      </div>

      <div style="display:flex; gap:10px; margin-bottom:12px;">
        <button class="icon-btn" id="taboo-mic-btn" title="Nói bằng micro">🎙️</button>
        <input type="text" id="taboo-input" class="chat-text-input" placeholder="Mô tả khái niệm bằng tiếng Anh (VD: It's a feeling when you...)" />
        <button class="btn btn-primary" id="taboo-check-btn">Kiểm tra</button>
      </div>

      <div id="taboo-feedback"></div>

      <div class="activity-nav">
        <button class="btn btn-secondary" id="taboo-sample-btn">🔊 Xem & Nghe mẫu chuẩn B2</button>
        <button class="btn btn-emerald" id="taboo-next-btn">Thẻ tiếp theo →</button>
      </div>
    </div>
  `;

  const inputEl = document.getElementById('taboo-input');
  const fbEl = document.getElementById('taboo-feedback');

  document.getElementById('taboo-check-btn').addEventListener('click', () => {
    const val = inputEl.value.trim();
    if (val.split(/\s+/).length < 4) {
      toast('Hãy mô tả ít nhất 4–5 từ thành 1 câu hoàn chỉnh nhé!');
      return;
    }
    const lower = val.toLowerCase();
    const violated = card.forbidden.filter(f => new RegExp(`\\b${f}\\b`, 'i').test(lower));
    const usedTarget = lower.includes(card.target.toLowerCase());

    if (violated.length || usedTarget) {
      playChime('error', appState.settings.soundFx);
      fbEl.innerHTML = `
        <div class="feedback-box error">
          ❌ Bạn lỡ chạm từ cấm: <strong>${escapeHtml([...violated, ...(usedTarget ? [card.target] : [])].join(', '))}</strong>! Thử đi vòng bằng mô tả công dụng hoặc cảm giác nhé.
        </div>
      `;
    } else {
      playChime('success', appState.settings.soundFx);
      fbEl.innerHTML = `
        <div class="feedback-box success">
          🎉 <strong>Paraphrase thành công!</strong> Bạn không chạm từ cấm nào và giữ được mạch giao tiếp liên tục.
          <div style="margin-top:8px; font-size:0.86rem;">Tham khảo cách bản xứ: <em>"${escapeHtml(card.sample)}"</em></div>
        </div>
      `;
    }
  });

  document.getElementById('taboo-sample-btn').addEventListener('click', () => {
    fbEl.innerHTML = `
      <div class="feedback-box info">
        <strong>🎙️ Mẫu Paraphrase B2:</strong> "${escapeHtml(card.sample)}"
      </div>
    `;
    speakText(card.sample, { accent: appState.settings.accent, rate: appState.settings.rate });
  });

  document.getElementById('taboo-next-btn').addEventListener('click', () => {
    tabooIdx += 1;
    renderTabooGame(container);
  });

  const micBtn = document.getElementById('taboo-mic-btn');
  micBtn.addEventListener('click', async () => {
    if (activeRecorder && activeRecorder.isRecording) {
      const res = await activeRecorder.stop();
      activeRecorder = null;
      micBtn.textContent = '🎙️';
      if (res.transcript) inputEl.value = res.transcript;
      return;
    }
    activeRecorder = new VoiceRecorderSession();
    const ok = await activeRecorder.start({
      accent: 'en-US',
      onTranscript: (t) => { inputEl.value = t; },
      onError: (m) => toast(m)
    });
    if (ok) micBtn.textContent = '⏹';
  });
}

function renderMultiAccentArena(container) {
  const item = MULTI_ACCENT_ARENA[accentIdx % MULTI_ACCENT_ARENA.length];

  container.innerHTML = `
    <div class="activity-card">
      <div class="activity-badge">🌍 MULTI-ACCENT LISTENING • ${escapeHtml(item.badge)}</div>
      <h2 class="activity-title">Nghe Tốc Độ Thật & Chọn Đúng Ý (${(accentIdx % MULTI_ACCENT_ARENA.length) + 1}/${MULTI_ACCENT_ARENA.length})</h2>
      <p class="activity-desc">
        Đừng chỉ quen 1 giọng! Bấm nghe và chọn câu trả lời đúng ngay lần nghe đầu tiên.
      </p>

      <div class="audio-bar">
        <button class="play-circle" id="arena-play">▶</button>
        <div>
          <div style="font-weight:800;">Phát câu nói (${escapeHtml(item.badge)})</div>
          <div style="font-size:0.82rem; color:var(--text-light);">${escapeHtml(item.question)}</div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;" id="arena-options">
        ${item.options.map((opt, idx) => `
          <button class="option-card" data-opt="${idx}">
            <strong>${String.fromCharCode(65 + idx)}.</strong> ${escapeHtml(opt.text)}
          </button>
        `).join('')}
      </div>

      <div id="arena-feedback"></div>

      <div class="activity-nav">
        <button class="btn btn-secondary" id="arena-replay">🔊 Nghe lại chậm (0.85x)</button>
        <button class="btn btn-primary" id="arena-next">Đổi sang giọng tiếp theo →</button>
      </div>
    </div>
  `;

  document.getElementById('arena-play').addEventListener('click', () => {
    speakText(item.sentence, { accent: item.accent, rate: 1.05 });
  });
  document.getElementById('arena-replay').addEventListener('click', () => {
    speakText(item.sentence, { accent: item.accent, rate: 0.85 });
  });

  container.querySelectorAll('[data-opt]').forEach(btn => {
    btn.addEventListener('click', () => {
      const opt = item.options[Number(btn.dataset.opt)];
      btn.classList.add(opt.correct ? 'selected-correct' : 'selected-wrong');
      playChime(opt.correct ? 'success' : 'error', appState.settings.soundFx);
      document.getElementById('arena-feedback').innerHTML = `
        <div class="feedback-box ${opt.correct ? 'success' : 'error'}">
          <div style="font-weight:800; margin-bottom:4px;">
            ${opt.correct ? '✅ Chính xác!' : '❌ Chưa đúng rồi!'}
          </div>
          <div><strong>Transcript:</strong> "${escapeHtml(item.sentence)}"</div>
          <div style="margin-top:4px; font-size:0.86rem;">💡 ${escapeHtml(item.note)}</div>
        </div>
      `;
    });
  });

  document.getElementById('arena-next').addEventListener('click', () => {
    accentIdx += 1;
    renderMultiAccentArena(container);
  });
}

// ============================================================================
// 4. SMART SRS REVIEW VIEW (ACTIVE RECALL + YOUGLISH + BULK IMPORT)
// ============================================================================
function maskPhraseInExample(example, phrase) {
  if (!example || !phrase) return '';
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'i');
  if (re.test(example)) {
    return escapeHtml(example).replace(new RegExp(escapeHtml(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '<span class="cs-link">________</span>');
  }
  return escapeHtml(example);
}

function renderSrsView() {
  const dueCards = getDueCards(appState);
  const currentCard = dueCards[0] || null;

  mainEl.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">🧠 Kho Ôn Tập Active Recall (SRS)</h1>
        <p class="section-sub">Gõ hoặc nói lại cụm bị che trước khi lật thẻ để kích hoạt trí nhớ sâu (phím tắt: <span class="kbd-hint">Space</span> Lật · <span class="kbd-hint">A</span> Nghe · <span class="kbd-hint">1–4</span> Chấm).</p>
      </div>
      <span class="chip" style="background:var(--primary-soft); color:var(--primary); font-size:0.85rem; padding:7px 12px;">
        Đến hạn: <strong>${dueCards.length}</strong> / Tổng ${appState.srsCards.length} thẻ
      </span>
    </div>

    <div class="srs-stage">
      ${currentCard ? `
        <div class="flashcard">
          <span class="chip">${escapeHtml(currentCard.source)}</span>
          <div class="flashcard-prompt">${escapeHtml(currentCard.promptVi)}</div>

          ${!srsRevealed ? `
            ${currentCard.example ? `
              <div class="recall-example-box">
                ${maskPhraseInExample(currentCard.example, currentCard.phrase)}
              </div>
            ` : ''}

            <div style="display:flex; gap:8px; max-width:480px; margin:16px auto 0;">
              <input
                type="text"
                id="srs-recall-input"
                class="input-field"
                style="flex:1;"
                placeholder="Thử gõ lại cụm tiếng Anh (Active Recall)..."
                value="${escapeHtml(srsRecallInput)}"
                autocomplete="off"
              />
              <button class="btn btn-primary" id="srs-check-recall-btn">Kiểm tra</button>
            </div>

            <div style="margin-top:14px;">
              <button class="btn btn-ghost btn-sm" id="srs-flip-btn">Hoặc lật xem đáp án & nghe 🔊 <span class="kbd-hint">Space</span></button>
            </div>
          ` : `
            <div class="flashcard-answer">
              ${srsRecallResult ? `
                <div class="feedback-box ${srsRecallResult.ok ? 'success' : 'info'}" style="margin:0 0 14px; text-align:left; padding:10px 14px;">
                  ${srsRecallResult.ok
                    ? '🎯 <strong>Active Recall chuẩn xác!</strong> Não bạn đã bật đúng cụm từ này (+10 XP).'
                    : `💡 Bạn gõ: "<em>${escapeHtml(srsRecallResult.typed)}</em>" — hãy đọc to đáp án chuẩn bên dưới 2 lần nhé!`}
                </div>
              ` : ''}

              <div class="flashcard-phrase">"${escapeHtml(currentCard.phrase)}"</div>
              ${currentCard.example ? `
                <div class="recall-example-box" style="margin:10px 0;">
                  "${escapeHtml(currentCard.example)}"
                </div>
              ` : ''}
              <div style="font-size:0.88rem; color:var(--text-muted); margin-bottom:14px;">💡 ${escapeHtml(currentCard.note)}</div>

              <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-secondary btn-sm" id="srs-listen-btn">🔊 Nghe cụm <span class="kbd-hint">A</span></button>
                ${currentCard.example ? `<button class="btn btn-secondary btn-sm" id="srs-listen-ex-btn">🔊 Nghe cả câu</button>` : ''}
                <a
                  class="btn btn-secondary btn-sm"
                  href="https://youglish.com/pronounce/${encodeURIComponent(currentCard.phrase)}/english/us"
                  target="_blank"
                  rel="noopener noreferrer"
                  style="text-decoration:none;"
                >🎬 Nghe người thật (YouGlish)</a>
              </div>

              <div class="srs-rating-row">
                <button class="rate-btn rate-again" data-grade="again">Quên <span class="kbd-hint">1</span><span>10 phút</span></button>
                <button class="rate-btn rate-hard" data-grade="hard">Khó <span class="kbd-hint">2</span><span>${Math.max(1, Math.round((currentCard.intervalDays || 1) * 1.2))} ngày</span></button>
                <button class="rate-btn rate-good" data-grade="good">Tốt <span class="kbd-hint">3</span><span>${Math.max(2, Math.round((currentCard.intervalDays || 1) * 2.3))} ngày</span></button>
                <button class="rate-btn rate-easy" data-grade="easy">Quá dễ <span class="kbd-hint">4</span><span>${Math.max(4, Math.round((currentCard.intervalDays || 1) * 3.5))} ngày</span></button>
              </div>
            </div>
          `}
        </div>
      ` : `
        <div class="flashcard">
          <div style="font-size:2.6rem;">🎉</div>
          <h2 style="margin:8px 0;">Bạn đã ôn sạch thẻ SRS hôm nay!</h2>
          <p style="color:var(--text-muted); margin-bottom:18px;">
            Hệ thống sẽ tự nhắc lại đúng thời điểm não sắp quên. Quay lại lộ trình để nạp thêm cụm mới hoặc dán danh sách cụm bên dưới.
          </p>
          <button class="btn btn-primary" id="srs-go-roadmap">Về Lộ trình học tiếp →</button>
        </div>
      `}

      <div class="activity-card" style="margin-top:20px;">
        <h3 style="font-size:1rem; font-weight:800; margin-bottom:10px;">➕ Thêm 1 cụm mới hoặc Dán danh sách hàng loạt</h3>
        <div style="display:grid; gap:10px;">
          <input type="text" id="new-srs-vi" class="input-field" placeholder="Tình huống tiếng Việt (VD: Nói 'tùy bạn thôi' một cách thân thiện)" />
          <input type="text" id="new-srs-en" class="input-field" placeholder="Cụm tiếng Anh (VD: Totally up to you!)" />
          <button class="btn btn-secondary btn-sm" id="add-custom-srs" style="width:fit-content;">+ Lưu 1 thẻ mới</button>
        </div>

        <hr class="divider" style="margin:18px 0;" />

        <div style="font-size:0.86rem; font-weight:700; margin-bottom:6px;">📥 Nhập nhanh nhiều cụm từ Word / Excel / Notion</div>
        <p style="font-size:0.78rem; color:var(--text-light); margin-bottom:8px;">Mỗi dòng 1 cụm theo mẫu: <code>Cụm tiếng Anh | Nghĩa tiếng Việt</code></p>
        <textarea id="bulk-srs-input" class="input-field" rows="3" style="width:100%; resize:vertical;" placeholder="grab a bite | ăn nhẹ nhanh&#10;make up my mind | đưa ra quyết định&#10;sort of | đại khái, hơi hơi"></textarea>
        <button class="btn btn-primary btn-sm" id="bulk-import-btn" style="margin-top:8px;">Nhập hàng loạt vào SRS</button>
      </div>
    </div>
  `;

  const flipCard = (recallCheck = false) => {
    if (!currentCard) return;
    if (recallCheck) {
      const typed = document.getElementById('srs-recall-input')?.value.trim() || '';
      srsRecallInput = typed;
      if (typed) {
        const ok = normalizeEnglish(typed) === normalizeEnglish(currentCard.phrase);
        srsRecallResult = { ok, typed };
        if (ok) {
          awardXp(appState, 10);
          playChime('success', appState.settings.soundFx);
        }
      } else {
        srsRecallResult = null;
      }
    } else {
      srsRecallResult = null;
    }
    srsRevealed = true;
    renderSrsView();
    speakText(currentCard.example || currentCard.phrase, { accent: appState.settings.accent, rate: appState.settings.rate });
  };

  document.getElementById('srs-check-recall-btn')?.addEventListener('click', () => flipCard(true));
  document.getElementById('srs-recall-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') flipCard(true);
  });
  document.getElementById('srs-flip-btn')?.addEventListener('click', () => flipCard(false));

  document.getElementById('srs-listen-btn')?.addEventListener('click', () => {
    speakText(currentCard.phrase, { accent: appState.settings.accent, rate: appState.settings.rate });
  });
  document.getElementById('srs-listen-ex-btn')?.addEventListener('click', () => {
    speakText(currentCard.example, { accent: appState.settings.accent, rate: appState.settings.rate });
  });

  mainEl.querySelectorAll('[data-grade]').forEach(btn => {
    btn.addEventListener('click', () => {
      gradeSrsCard(appState, currentCard.id, btn.dataset.grade);
      awardXp(appState, 5);
      playChime('success', appState.settings.soundFx);
      srsRevealed = false;
      srsRecallInput = '';
      srsRecallResult = null;
      updateGlobalChrome();
      renderSrsView();
    });
  });

  document.getElementById('srs-go-roadmap')?.addEventListener('click', () => navigate('roadmap'));

  document.getElementById('add-custom-srs').addEventListener('click', () => {
    const vi = document.getElementById('new-srs-vi').value.trim();
    const en = document.getElementById('new-srs-en').value.trim();
    if (!vi || !en) {
      toast('Nhập đủ cả tình huống tiếng Việt và cụm tiếng Anh nhé!');
      return;
    }
    addSrsCard(appState, { promptVi: vi, phrase: en, note: 'Cụm cá nhân bạn tự thêm.', source: 'Tự tạo' });
    updateGlobalChrome();
    toast('✅ Đã thêm thẻ mới vào Kho SRS!');
    renderSrsView();
  });

  document.getElementById('bulk-import-btn').addEventListener('click', () => {
    const raw = document.getElementById('bulk-srs-input').value.trim();
    if (!raw) {
      toast('Hãy dán ít nhất 1 dòng theo mẫu "English | Nghĩa Việt" nhé!');
      return;
    }
    const count = bulkAddSrsCards(appState, raw);
    updateGlobalChrome();
    if (count > 0) {
      playChime('success', appState.settings.soundFx);
      toast(`✅ Đã nhập thành công ${count} cụm vào Kho SRS!`);
      renderSrsView();
    } else {
      toast('⚠️ Không tìm thấy dòng hợp lệ (cần dấu "|" giữa cụm Anh và nghĩa Việt).');
    }
  });
}

// ============================================================================
// 5. KPI DASHBOARD VIEW (B1 → B2 QUANTITATIVE TRACKER)
// ============================================================================
function renderKpiView() {
  const s = appState.stats;
  const lessonPct = Math.round((s.completedLessons.length / LESSONS.length) * 100);
  const dictAcc = s.dictationChecked ? Math.round((s.dictationCorrect / s.dictationChecked) * 100) : 0;
  const avgWpm = s.wpmHistory.length
    ? Math.round(s.wpmHistory.reduce((acc, x) => acc + x.round3, 0) / s.wpmHistory.length)
    : 0;
  const wpmPct = Math.min(100, Math.round((avgWpm / 140) * 100));
  const chunkPct = Math.min(100, Math.round((appState.srsCards.length / 50) * 100));

  mainEl.innerHTML = `
    <div class="section-header">
      <div>
        <h1 class="section-title">📈 Bảng Chỉ Số Tiến Bộ Thực Tế (B1 → B2)</h1>
        <p class="section-sub">Đo bằng năng lực nghe nối âm, tốc độ nói WPM và lượt hội thoại thật — không dùng điểm ảo.</p>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div style="font-size:0.82rem; font-weight:700; color:var(--text-light);">TIẾN ĐỘ LỘ TRÌNH</div>
        <div class="kpi-value">${lessonPct}%</div>
        <div style="font-size:0.82rem; color:var(--text-muted);">${s.completedLessons.length} / ${LESSONS.length} bài cốt lõi hoàn thành</div>
        <div class="progress-track"><div class="progress-fill" style="width:${lessonPct}%"></div></div>
      </div>

      <div class="kpi-card">
        <div style="font-size:0.82rem; font-weight:700; color:var(--text-light);">TỐC ĐỘ NÓI 4/3/2</div>
        <div class="kpi-value">${avgWpm ? avgWpm + ' WPM' : 'Chưa đo'}</div>
        <div style="font-size:0.82rem; color:var(--text-muted);">Mục tiêu B2 tự nhiên: 130–150 WPM</div>
        <div class="progress-track"><div class="progress-fill" style="width:${wpmPct}%"></div></div>
      </div>

      <div class="kpi-card">
        <div style="font-size:0.82rem; font-weight:700; color:var(--text-light);">ĐỘ NHẠY NGHE NỐI ÂM</div>
        <div class="kpi-value">${s.dictationChecked ? dictAcc + '%' : '—'}</div>
        <div style="font-size:0.82rem; color:var(--text-muted);">${s.dictationCorrect}/${s.dictationChecked} câu Micro-Dictation chuẩn</div>
        <div class="progress-track"><div class="progress-fill" style="width:${dictAcc}%"></div></div>
      </div>

      <div class="kpi-card">
        <div style="font-size:0.82rem; font-weight:700; color:var(--text-light);">VỐN CHUNKS CHỦ ĐỘNG</div>
        <div class="kpi-value">${appState.srsCards.length} cụm</div>
        <div style="font-size:0.82rem; color:var(--text-muted);">${s.roleplayTurns} lượt hội thoại thực chiến</div>
        <div class="progress-track"><div class="progress-fill" style="width:${chunkPct}%"></div></div>
      </div>
    </div>

    <div class="activity-card">
      <h2 style="font-size:1.1rem; font-weight:800; margin-bottom:10px;">🎯 Checklist Chuyển Hóa Từ B1 Lên Giao Tiếp Tự Tin (B2)</h2>
      <div style="display:grid; gap:10px;">
        <div class="mission-item ${s.dictationCorrect >= 3 ? 'hit' : ''}">
          <span>${s.dictationCorrect >= 3 ? '✅' : '⬜'}</span>
          <span>Giải mã thành công ít nhất 3 câu nối âm tốc độ thật (Connected Speech)</span>
        </div>
        <div class="mission-item ${s.wpmHistory.length >= 1 ? 'hit' : ''}">
          <span>${s.wpmHistory.length >= 1 ? '✅' : '⬜'}</span>
          <span>Hoàn thành ít nhất 1 phiên bứt tốc 3 vòng theo kỹ thuật 4/3/2 của Paul Nation</span>
        </div>
        <div class="mission-item ${s.roleplayTurns >= 6 ? 'hit' : ''}">
          <span>${s.roleplayTurns >= 6 ? '✅' : '⬜'}</span>
          <span>Thực chiến ít nhất 6 lượt hội thoại Roleplay với nhân vật nước ngoài</span>
        </div>
        <div class="mission-item ${s.completedLessons.length >= LESSONS.length ? 'hit' : ''}">
          <span>${s.completedLessons.length >= LESSONS.length ? '✅' : '⬜'}</span>
          <span>Hoàn thành trọn bộ 4 giai đoạn từ Giải mã tai → Lego → 4/3/2 → Phản biện B2</span>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// NOTEBOOK DRAWER & 2-MINUTE DIAGNOSTIC QUIZ
// ============================================================================
function renderNotebookList() {
  const listEl = document.getElementById('notebook-list');
  if (!listEl) return;
  const notes = appState.notebook || [];
  if (!notes.length) {
    listEl.innerHTML = '<div style="font-size:0.84rem; color:var(--text-light); text-align:center; padding:12px;">Chưa có ghi chú nào. Lưu cụm hay ngay khi đang học nhé!</div>';
    return;
  }
  listEl.innerHTML = notes.map((n, i) => `
    <div class="notebook-entry">
      <div>
        <div style="font-weight:800; font-size:0.9rem;">${escapeHtml(n.phrase)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(n.note)}</div>
      </div>
      <div style="display:flex; gap:6px;">
        <button class="icon-btn" style="width:32px; height:32px; font-size:0.85rem;" data-nb-speak="${i}" title="Nghe">🔊</button>
        <button class="icon-btn" style="width:32px; height:32px; font-size:0.85rem;" data-nb-del="${i}" title="Xóa">✕</button>
      </div>
    </div>
  `).join('');

  listEl.querySelectorAll('[data-nb-speak]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = appState.notebook[Number(btn.dataset.nbSpeak)];
      if (item) speakText(item.phrase, { accent: appState.settings.accent, rate: appState.settings.rate });
    });
  });
  listEl.querySelectorAll('[data-nb-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.notebook.splice(Number(btn.dataset.nbDel), 1);
      saveState(appState);
      renderNotebookList();
    });
  });
}

function openNotebookModal() {
  renderNotebookList();
  document.getElementById('notebook-modal').classList.remove('hidden');
  document.getElementById('nb-phrase').focus();
}

function openDiagnosticModal() {
  diagStep = 0;
  diagAnswers = [];
  renderDiagnosticBody();
  document.getElementById('diagnostic-modal').classList.remove('hidden');
}

function renderDiagnosticBody() {
  const bodyEl = document.getElementById('diag-body');
  if (!bodyEl) return;

  if (diagStep < DIAGNOSTIC_QUIZ.length) {
    const q = DIAGNOSTIC_QUIZ[diagStep];
    bodyEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="chip" style="background:var(--primary-soft); color:var(--primary);">Câu ${diagStep + 1} / ${DIAGNOSTIC_QUIZ.length}</span>
        <span style="font-size:0.8rem; color:var(--text-light); font-weight:700;">${escapeHtml(q.axisLabel)}</span>
      </div>
      <div style="font-size:1.02rem; font-weight:800; line-height:1.45;">${escapeHtml(q.prompt)}</div>
      ${q.audio ? `
        <div class="audio-bar" style="margin:4px 0;">
          <button class="play-circle" id="diag-play-btn" style="width:44px; height:44px;">▶</button>
          <div>
            <div style="font-weight:700; font-size:0.88rem;">Nghe câu nói tốc độ thật (1.05x)</div>
            <div style="font-size:0.76rem; color:var(--text-light);">Bấm nghe 1–2 lần rồi chọn đáp án đúng</div>
          </div>
        </div>
      ` : ''}
      <div style="display:flex; flex-direction:column; gap:9px;">
        ${q.options.map((opt, idx) => `
          <button class="option-card" data-diag-opt="${idx}">
            <strong>${String.fromCharCode(65 + idx)}.</strong> ${escapeHtml(opt.text)}
          </button>
        `).join('')}
      </div>
    `;

    document.getElementById('diag-play-btn')?.addEventListener('click', () => {
      speakText(q.audio, { accent: 'en-US', rate: 1.05 });
    });

    bodyEl.querySelectorAll('[data-diag-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = q.options[Number(btn.dataset.diagOpt)];
        diagAnswers.push({ axis: q.axis, axisLabel: q.axisLabel, ok: chosen.correct, recommendedLessonId: q.recommendedLessonId });
        playChime(chosen.correct ? 'success' : 'error', appState.settings.soundFx);
        diagStep += 1;
        renderDiagnosticBody();
      });
    });
    return;
  }

  // Diagnostic Summary Result
  const score = diagAnswers.filter(a => a.ok).length;
  const firstWeak = diagAnswers.find(a => !a.ok);
  const recLessonId = firstWeak ? firstWeak.recommendedLessonId : 'w7-addon-discourse';
  const recLabel = firstWeak ? firstWeak.axisLabel : 'Phá băng phản xạ 4/3/2 (Giai đoạn 3)';
  const recLesson = LESSONS.find(l => l.id === recLessonId) || LESSONS[0];

  appState.stats.diagnosticResult = {
    score,
    label: recLabel,
    recommendedLessonId: recLessonId
  };
  awardXp(appState, 20);
  saveState(appState);

  bodyEl.innerHTML = `
    <div style="text-align:center;">
      <div style="font-size:2.4rem;">${score === 3 ? '🚀' : score >= 1 ? '🎯' : '🌱'}</div>
      <h3 style="font-size:1.18rem; font-weight:800; margin:6px 0;">Kết quả chẩn đoán nhanh: ${score}/${DIAGNOSTIC_QUIZ.length}</h3>
      <p style="font-size:0.86rem; color:var(--text-muted);">Hệ thống đã phân tích 3 trục kỹ năng giao tiếp của bạn:</p>
    </div>

    <div style="display:grid; gap:8px;">
      ${diagAnswers.map(a => `
        <div class="mission-item ${a.ok ? 'hit' : ''}">
          <span>${a.ok ? '✅' : '🎯'}</span>
          <span><strong>${escapeHtml(a.axisLabel)}:</strong> ${a.ok ? 'Khá vững' : 'Cần ưu tiên phá băng trước'}</span>
        </div>
      `).join('')}
    </div>

    <div class="feedback-box info" style="margin-top:0;">
      <strong>Lộ trình đề xuất cho bạn:</strong> Bắt đầu ngay từ <strong>${escapeHtml(recLesson.week)} — ${escapeHtml(recLesson.title)}</strong>.
    </div>

    <div style="display:flex; justify-content:flex-end; gap:10px;">
      <button class="btn btn-secondary btn-sm" id="diag-close-done">Để sau</button>
      <button class="btn btn-primary" id="diag-go-lesson">Vào bài học gợi ý →</button>
    </div>
  `;

  document.getElementById('diag-close-done').addEventListener('click', () => {
    document.getElementById('diagnostic-modal').classList.add('hidden');
    if (currentView === 'roadmap') renderRoadmap();
  });
  document.getElementById('diag-go-lesson').addEventListener('click', () => {
    document.getElementById('diagnostic-modal').classList.add('hidden');
    openLesson(recLesson.id);
  });
}

// ============================================================================
// SETTINGS MODAL & GLOBAL BINDINGS
// ============================================================================
function initGlobalEvents() {
  document.querySelectorAll('.nav-item, .bottom-tab').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.view));
  });

  const setStudyMode = (mode) => {
    appState.settings.mode = mode;
    saveState(appState);
    updateGlobalChrome();
    toast(mode === 'busy'
      ? '⚡ Đã bật Chế độ Bận rộn 15 phút (Shadowing + Roleplay)'
      : '📚 Đã bật Chế độ Chuẩn 45 phút (Đủ 5 bước SLA)');
  };

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setStudyMode(btn.dataset.mode));
  });

  document.getElementById('mobile-mode-btn')?.addEventListener('click', () => {
    setStudyMode(appState.settings.mode === 'busy' ? 'standard' : 'busy');
  });

  // Light / Dark-Teal Theme Toggle
  const toggleTheme = () => {
    appState.settings.theme = appState.settings.theme === 'dark' ? 'light' : 'dark';
    saveState(appState);
    applyTheme(appState.settings.theme);
    toast(appState.settings.theme === 'dark' ? '🌙 Đã bật Dark-Teal dịu mắt' : '☀️ Đã chuyển sang giao diện Sáng');
  };
  document.getElementById('desktop-theme-btn')?.addEventListener('click', toggleTheme);
  document.getElementById('mobile-theme-btn')?.addEventListener('click', toggleTheme);

  // Zen Mode Exit Pill
  document.getElementById('zen-exit-btn')?.addEventListener('click', () => {
    setZenMode(false);
    toast('Đã thoát Zen Mode');
  });

  // Notebook Modal Events
  const nbModal = document.getElementById('notebook-modal');
  document.getElementById('close-notebook-btn')?.addEventListener('click', () => nbModal.classList.add('hidden'));
  nbModal?.addEventListener('click', (e) => { if (e.target === nbModal) nbModal.classList.add('hidden'); });
  document.getElementById('nb-save-srs-btn')?.addEventListener('click', () => {
    const phrase = document.getElementById('nb-phrase').value.trim();
    const note = document.getElementById('nb-note').value.trim();
    if (!phrase) {
      toast('Nhập cụm tiếng Anh cần lưu trước nhé!');
      return;
    }
    appState.notebook.unshift({ phrase, note: note || 'Ghi chú nhanh trong bài học' });
    addSrsCard(appState, {
      promptVi: note || `Nhớ & nói cụm "${phrase}"`,
      phrase,
      note: 'Lưu từ Sổ tay nhanh.',
      source: '📒 Sổ tay'
    });
    saveState(appState);
    document.getElementById('nb-phrase').value = '';
    document.getElementById('nb-note').value = '';
    renderNotebookList();
    updateGlobalChrome();
    playChime('success', appState.settings.soundFx);
    toast('✅ Đã lưu vào Sổ tay & Kho SRS!');
  });

  // Diagnostic Modal Events
  const diagModal = document.getElementById('diagnostic-modal');
  document.getElementById('close-diag-btn')?.addEventListener('click', () => diagModal.classList.add('hidden'));
  diagModal?.addEventListener('click', (e) => { if (e.target === diagModal) diagModal.classList.add('hidden'); });

  // SRS Keyboard Shortcuts (Space=Flip, A=Audio, 1-4=Grade)
  document.addEventListener('keydown', (e) => {
    if (currentView !== 'srs') return;
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const dueCards = getDueCards(appState);
    if (!dueCards.length) return;

    if (e.code === 'Space' && !srsRevealed) {
      e.preventDefault();
      document.getElementById('srs-flip-btn')?.click();
    } else if (e.key.toLowerCase() === 'a' && srsRevealed) {
      e.preventDefault();
      document.getElementById('srs-listen-btn')?.click();
    } else if (srsRevealed && ['1', '2', '3', '4'].includes(e.key)) {
      const map = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
      document.querySelector(`[data-grade="${map[e.key]}"]`)?.click();
    }
  });

  const modal = document.getElementById('settings-modal');
  const accentEl = document.getElementById('accent-select');
  const rateEl = document.getElementById('rate-range');
  const rateValEl = document.getElementById('rate-value');
  const soundEl = document.getElementById('sound-fx-toggle');
  const keyEl = document.getElementById('gemini-key-input');

  const openModal = () => {
    accentEl.value = appState.settings.accent;
    rateEl.value = appState.settings.rate;
    rateValEl.textContent = `${appState.settings.rate}x`;
    soundEl.checked = appState.settings.soundFx;
    keyEl.value = appState.settings.geminiKey || '';
    modal.classList.remove('hidden');
  };

  document.getElementById('open-settings-btn').addEventListener('click', openModal);
  document.getElementById('mobile-settings-btn')?.addEventListener('click', openModal);
  document.getElementById('close-settings-btn').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  // PWA Install prompt (Android Chrome / Desktop Edge & Chrome)
  let deferredInstallPrompt = null;
  const installBtn = document.getElementById('pwa-install-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn?.classList.remove('hidden');
  });
  installBtn?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.classList.add('hidden');
  });

  // Register Service Worker for PWA offline caching
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  rateEl.addEventListener('input', () => {
    rateValEl.textContent = `${Number(rateEl.value).toFixed(2).replace(/\.00$/, '.0')}x`;
  });

  document.getElementById('save-settings-btn').addEventListener('click', () => {
    appState.settings.accent = accentEl.value;
    appState.settings.rate = Number(rateEl.value);
    appState.settings.soundFx = soundEl.checked;
    appState.settings.geminiKey = keyEl.value.trim();
    saveState(appState);
    modal.classList.add('hidden');
    toast('✅ Đã lưu cài đặt giọng đọc & AI!');
    if (currentView === 'lesson') renderLessonView();
  });

  document.getElementById('reset-progress-btn').addEventListener('click', () => {
    if (!confirm('Bạn có chắc muốn đặt lại toàn bộ tiến độ và thẻ SRS về mặc định?')) return;
    appState = resetAllState();
    modal.classList.add('hidden');
    updateGlobalChrome();
    navigate('roadmap');
    toast('↺ Đã đặt lại toàn bộ tiến độ.');
  });
}

// Boot
applyTheme(appState.settings.theme);
initGlobalEvents();
updateGlobalChrome();
renderCurrentView();
