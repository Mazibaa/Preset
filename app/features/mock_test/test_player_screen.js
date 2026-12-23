import { getTestSession, saveTestSession } from '../../db/test_session_repo.js';
import { shuffleQuestionOptions } from './shuffle_engine.js';
import { navigate } from '../../core/router.js';
import { showToast } from '../../core/security.js';

let timerHandle = null;

function clearPlayerTimer() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

export async function renderMockPlayerScreen(container, sessionId) {
  clearPlayerTimer();
  const session = await getTestSession(sessionId);

  if (!session) {
    container.innerHTML = `<div class="empty-state">ટેસ્ટ સેશન મળ્યું નથી.</div>`;
    return;
  }

  if (session.status === 'completed') { navigate(`#/mock/result/${session.id}`); return; }
  if (!session.endsAt) {
    session.endsAt = Date.now() + (session.remainingSeconds || session.durationMinutes * 60) * 1000;
    await saveTestSession(session);
  }

  // Shuffle options once per question and cache in session
  if (!session.shuffledCache) {
    session.shuffledCache = {};
    session.questions.forEach((q) => {
      session.shuffledCache[q.id] = shuffleQuestionOptions(q);
    });
    await saveTestSession(session);
  }

  let currentIdx = session.currentIndex || 0;
  const secondsLeft = () => Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000));
  let remaining = secondsLeft();

  const formatTime = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const renderQuestion = () => {
    const q = session.questions[currentIdx];
    const shuffledQ = session.shuffledCache[q.id];
    const selectedOptId = session.answers[q.id] || null;
    const isMarked = session.markedForReview.includes(q.id);

    container.innerHTML = `
      <div class="player-topbar">
        <div>
          <strong>પ્રશ્ન ${currentIdx + 1}/${session.questions.length}</strong>
        </div>
        <div class="timer-pill" id="player-timer">⏱ ${formatTime(remaining)}</div>
      </div>

      <div class="pagination-row" style="margin-bottom:10px;">
        ${session.questions.map((item, i) => {
          const answered = Boolean(session.answers[item.id]);
          const marked = session.markedForReview.includes(item.id);
          return `
            <button class="page-pill ${i === currentIdx ? 'active' : ''}"
              style="${marked ? 'border-color:var(--amber);' : ''}"
              data-goto="${i}">${i + 1}${answered ? ' ✓' : ''}</button>
          `;
        }).join('')}
      </div>

      <article class="question-card">
        <div class="q-card-header">
          <span class="q-number-title">પ્રશ્ન ${currentIdx + 1}</span>
          <button class="q-action-btn ${isMarked ? 'active' : ''}" id="mark-review-btn">
            ⚑ ${isMarked ? 'માર્ક કરેલ' : 'રિવ્યૂ માટે માર્ક'}
          </button>
        </div>
        <div class="q-body">
          <div class="q-source-tag">${q.sourceLabel || ''}</div>
          <div class="q-text">${q.questionText}</div>
          <div class="q-options">
            ${shuffledQ.shuffledOptions.map((opt) => `
              <button class="q-option ${selectedOptId === opt.id ? 'selected-opt' : ''}"
                data-opt-id="${opt.id}" style="width:100%; text-align:left; cursor:pointer;">
                <span class="q-option-key">${opt.displayKey}</span>
                <span class="q-option-text">${opt.text}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </article>

      <div style="display:flex; gap:8px; margin-top:12px;">
        <button class="btn-primary" id="prev-q-btn" style="flex:1; background:var(--bg-muted); color:var(--text-primary);" ${currentIdx === 0 ? 'disabled' : ''}>
          ‹ પાછલું
        </button>
        <button class="btn-primary" id="clear-opt-btn" style="flex:1; background:var(--danger-soft); color:var(--danger);">
          જવાબ ભૂંસો
        </button>
        <button class="btn-primary" id="next-q-btn" style="flex:1;" ${currentIdx === session.questions.length - 1 ? 'disabled' : ''}>
          આગળ ›
        </button>
      </div>

      <button class="btn-primary btn-full" id="submit-mock-btn" style="margin-top:12px; background:var(--success);">
        ટેસ્ટ સબમિટ કરો
      </button>
    `;

    // Option select
    container.querySelectorAll('[data-opt-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const optId = btn.getAttribute('data-opt-id');
        session.answers[q.id] = optId;
        session.currentIndex = currentIdx;
        session.remainingSeconds = remaining;
        await saveTestSession(session);
        renderQuestion();
      });
    });

    // Palette jump
    container.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentIdx = Number(btn.getAttribute('data-goto'));
        session.currentIndex = currentIdx;
        saveTestSession(session);
        renderQuestion();
      });
    });

    container.querySelector('#mark-review-btn')?.addEventListener('click', async () => {
      const idx = session.markedForReview.indexOf(q.id);
      if (idx >= 0) session.markedForReview.splice(idx, 1);
      else session.markedForReview.push(q.id);
      await saveTestSession(session);
      renderQuestion();
    });

    container.querySelector('#clear-opt-btn')?.addEventListener('click', async () => {
      delete session.answers[q.id];
      await saveTestSession(session);
      renderQuestion();
    });

    container.querySelector('#prev-q-btn')?.addEventListener('click', () => {
      if (currentIdx > 0) {
        currentIdx--;
        session.currentIndex = currentIdx;
        saveTestSession(session);
        renderQuestion();
      }
    });

    container.querySelector('#next-q-btn')?.addEventListener('click', () => {
      if (currentIdx < session.questions.length - 1) {
        currentIdx++;
        session.currentIndex = currentIdx;
        saveTestSession(session);
        renderQuestion();
      }
    });

    container.querySelector('#submit-mock-btn')?.addEventListener('click', async () => {
      const confirmModal = document.getElementById('modal-root');
      confirmModal.innerHTML = `
        <div class="modal-overlay">
          <div class="modal-box">
            <div class="modal-header">
              <span class="modal-title">ટેસ્ટ સબમિટ કરવી છે?</span>
            </div>
            <p style="margin-bottom:14px; color:var(--text-secondary);">
              તમે ${Object.keys(session.answers).length}/${session.questions.length} પ્રશ્નોના જવાબ આપ્યા છે.
            </p>
            <div style="display:flex; gap:8px;">
              <button class="btn-primary" id="cancel-submit" style="flex:1; background:var(--bg-muted); color:var(--text-primary);">રદ કરો</button>
              <button class="btn-primary" id="confirm-submit" style="flex:1; background:var(--success);">સબમિટ કરો</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('cancel-submit').addEventListener('click', () => confirmModal.innerHTML = '');
      document.getElementById('confirm-submit').addEventListener('click', async () => {
        confirmModal.innerHTML = '';
        clearPlayerTimer();
        session.status = 'completed';
        session.submittedAt = new Date().toISOString();
        session.timeTakenSeconds = (session.durationMinutes * 60) - remaining;
        await saveTestSession(session);
        navigate(`#/mock/result/${session.id}`);
      });
    });
  };

  renderQuestion();

  timerHandle = setInterval(async () => {
    if (!location.hash.startsWith('#/mock/player/')) { clearPlayerTimer(); return; }
    remaining = secondsLeft();
    if (remaining <= 0) {
      clearPlayerTimer();
      session.status = 'completed';
      session.submittedAt = new Date().toISOString();
      session.timeTakenSeconds = session.durationMinutes * 60;
      await saveTestSession(session);
      document.getElementById('modal-root').innerHTML = '';
      showToast('સમય પૂરો થયો – ટેસ્ટ ઓટો-સબમિટ થઈ');
      navigate(`#/mock/result/${session.id}`);
      return;
    }
    const timerEl = document.getElementById('player-timer');
    if (timerEl) timerEl.textContent = `⏱ ${formatTime(remaining)}`;
  }, 1000);
}
