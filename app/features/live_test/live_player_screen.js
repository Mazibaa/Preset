import { APP_CONFIG } from '../../core/config.js';
import { getUserId } from '../../core/user_id.js';
import { getTestSession, saveTestSession } from '../../db/test_session_repo.js';
import { shuffleQuestionOptions } from '../mock_test/shuffle_engine.js';
import { getServerNow } from '../../core/time_sync.js';
import { navigate } from '../../core/router.js';
import { showToast } from '../../core/security.js';

let liveTimer = null;

export async function renderLivePlayerScreen(container, sessionId) {
  if (liveTimer) clearInterval(liveTimer);

  const session = await getTestSession(sessionId);
  if (!session || session.status === 'completed') {
    navigate('#/live/lobby');
    return;
  }

  if (!session.shuffledCache) {
    session.shuffledCache = {};
    session.questions.forEach((q) => {
      session.shuffledCache[q.id] = shuffleQuestionOptions(q);
    });
    await saveTestSession(session);
  }

  let currentIdx = session.currentIndex || 0;

  const autoSubmit = async (reason = 'સમય પૂરો થયો') => {
    if (liveTimer) clearInterval(liveTimer);
    session.status = 'completed';
    session.submittedAt = new Date().toISOString();
    await saveTestSession(session);
    fetch(`${APP_CONFIG.apiBaseUrl}/api/live/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test_id: session.testId, user_id: getUserId(), answers: session.answers })
    }).catch(() => showToast('સબમિટ સર્વર પર પહોંચ્યું નથી'));
    showToast(`${reason} – ટેસ્ટ ઓટો-સબમિટ થઈ`);
    navigate('#/live/result');
  };

  const render = () => {
    const q = session.questions[currentIdx];
    const sq = session.shuffledCache[q.id];
    const selected = session.answers[q.id] || null;

    container.innerHTML = `
      <div class="player-topbar">
        <span>🔴 લાઈવ | પ્રશ્ન ${currentIdx + 1}/${session.questions.length}</span>
        <span class="timer-pill" id="live-timer">⏱ --:--:--</span>
      </div>

      <div class="pagination-row">
        ${session.questions.map((item, i) => `
          <button class="page-pill ${i === currentIdx ? 'active' : ''}" data-goto="${i}">
            ${i + 1}${session.answers[item.id] ? ' ✓' : ''}
          </button>
        `).join('')}
      </div>

      <article class="question-card">
        <div class="q-card-header">
          <span class="q-number-title">પ્રશ્ન ${currentIdx + 1}</span>
        </div>
        <div class="q-body">
          <div class="q-text">${q.questionText}</div>
          <div class="q-options">
            ${sq.shuffledOptions.map((opt) => `
              <button class="q-option ${selected === opt.id ? 'selected-opt' : ''}"
                data-opt-id="${opt.id}" style="width:100%;text-align:left;">
                <span class="q-option-key">${opt.displayKey}</span>
                <span class="q-option-text">${opt.text}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </article>

      <div style="display:flex; gap:8px; margin-top:12px;">
        <button class="btn-primary" id="live-prev" style="flex:1; background:var(--bg-muted); color:var(--text-primary);" ${currentIdx === 0 ? 'disabled' : ''}>‹ પાછલું</button>
        <button class="btn-primary" id="live-next" style="flex:1;" ${currentIdx === session.questions.length - 1 ? 'disabled' : ''}>આગળ ›</button>
      </div>

      <button class="btn-primary btn-full" id="live-submit-btn" style="margin-top:12px; background:var(--success);">
        સબમિટ કરો
      </button>
    `;

    container.querySelectorAll('[data-opt-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        session.answers[q.id] = btn.getAttribute('data-opt-id');
        session.currentIndex = currentIdx;
        await saveTestSession(session);
        render();
      });
    });

    container.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentIdx = Number(btn.getAttribute('data-goto'));
        session.currentIndex = currentIdx;
        saveTestSession(session);
        render();
      });
    });

    container.querySelector('#live-prev')?.addEventListener('click', () => {
      if (currentIdx > 0) { currentIdx--; render(); }
    });
    container.querySelector('#live-next')?.addEventListener('click', () => {
      if (currentIdx < session.questions.length - 1) { currentIdx++; render(); }
    });
    container.querySelector('#live-submit-btn')?.addEventListener('click', () => autoSubmit('સબમિટ કર્યું'));
  };

  render();

  liveTimer = setInterval(() => {
    if (!location.hash.startsWith('#/live/player/')) { clearInterval(liveTimer); return; }
    const remMs = session.endTimeMs - getServerNow();
    const timerEl = document.getElementById('live-timer');
    if (remMs <= 0) {
      autoSubmit('લાઈવ ટેસ્ટનો સમય પૂરો થયો');
      return;
    }
    const totalSec = Math.floor(remMs / 1000);
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    if (timerEl) timerEl.textContent = `⏱ ${h}:${m}:${s}`;
  }, 1000);
}
