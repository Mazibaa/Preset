import { getLiveState, unlockLivePaper, getLiveConfig } from './live_lock_manager.js';
import { formatCountdown } from '../../core/time_sync.js';
import { saveTestSession } from '../../db/test_session_repo.js';
import { navigate } from '../../core/router.js';
import { requireOnline } from '../../core/network_monitor.js';
import { showToast } from '../../core/security.js';

let lobbyTimer = null;

export async function renderLiveLobbyScreen(container) {
  if (lobbyTimer) clearInterval(lobbyTimer);

  const draw = async () => {
    const { state, config, remainingMs } = await getLiveState();
    if (location.hash !== '#/live/lobby') { clearInterval(lobbyTimer); return; }

    if (state === 'DISABLED') {
      container.innerHTML = `<div class="empty-state">હાલ કોઈ લાઈવ ટેસ્ટ જાહેર કરાયેલ નથી.</div>`;
      return;
    }

    if (state === 'UPCOMING') {
      container.innerHTML = `
        <section class="profile-card" style="text-align:center; padding:28px 16px;">
          <div style="font-size:0.9rem; color:var(--text-muted);">આગામી લાઈવ ટેસ્ટ</div>
          <h2 style="font-size:1.15rem; margin:8px 0;">${config.title}</h2>
          <div style="font-size:1.8rem; font-weight:800; color:var(--primary); margin:12px 0;">
            ${formatCountdown(remainingMs)}
          </div>
          <p style="font-size:0.88rem; color:var(--text-secondary);">
            લાઈવ ટેસ્ટ શરૂ થવામાં બાકી સમય. નિર્ધારિત સમયે જ ટેસ્ટ ખુલશે.
          </p>
          <button class="btn-primary btn-full" style="margin-top:16px;" id="back-pyq-btn">મુખ્ય પેજ પર જાઓ</button>
        </section>
      `;
      container.querySelector('#back-pyq-btn')?.addEventListener('click', () => navigate('#/pyq'));
      return;
    }

    if (state === 'ACTIVE') {
      // Screenshot/Spec requirement: Direct paper nahi, bade words mein "જોઈન લાઈવ ટેસ્ટ" + remaining time
      container.innerHTML = `
        <section class="profile-card" style="text-align:center; padding:34px 18px;">
          <div style="font-size:0.85rem; color:var(--success); font-weight:700; margin-bottom:8px;">
            🟢 લાઈવ ટેસ્ટ ચાલુ છે
          </div>
          <h1 style="font-size:1.65rem; font-weight:800; letter-spacing:0.01em; margin-bottom:10px;">
            જોઈન લાઈવ ટેસ્ટ
          </h1>
          <div style="font-size:0.95rem; color:var(--text-secondary); margin-bottom:6px;">
            ${config.title}
          </div>
          <div style="font-size:1.45rem; font-weight:800; color:var(--danger); margin:14px 0;" id="lobby-remaining">
            બાકી સમય: ${formatCountdown(remainingMs)}
          </div>
          <p style="font-size:0.86rem; color:var(--text-muted); margin-bottom:18px;">
            સમય પૂરો થતાં જ પેપર આપોઆપ સબમિટ થશે. ટેસ્ટ દરમિયાન કોઈ જાહેરાત નહીં આવે.
          </p>
          <button class="btn-primary btn-full" id="join-live-btn" style="padding:15px; font-size:1.08rem;">
            હવે જોઈન કરો
          </button>
        </section>
      `;

      container.querySelector('#join-live-btn')?.addEventListener('click', async () => {
        if (!requireOnline('લાઈવ ટેસ્ટ જોઈન કરવા')) return;
        try {
          const questions = await unlockLivePaper(config);
          if (!questions || questions.length === 0) {
            showToast('પેપર લોડ થયું નથી');
            return;
          }

          const session = {
            id: `live_${config.test_id}_${Date.now()}`,
            type: 'live',
            testId: config.test_id,
            title: config.title,
            createdAt: new Date().toISOString(),
            endTimeMs: new Date(config.end_time_iso).getTime(),
            durationMinutes: config.duration_minutes || 120,
            positiveMark: config.positive_mark ?? 1,
            negativeMark: config.negative_mark ?? 0.25,
            questions,
            answers: {},
            markedForReview: [],
            currentIndex: 0,
            status: 'in_progress'
          };
          await saveTestSession(session);
          navigate(`#/live/player/${session.id}`);
        } catch (err) {
          showToast(err.message || 'અનલોક કરવામાં ભૂલ');
        }
      });
      return;
    }

    // ENDED
    container.innerHTML = `
      <section class="profile-card" style="text-align:center; padding:28px 16px;">
        <div style="font-size:2rem;">✅</div>
        <h2 style="font-size:1.15rem; margin:8px 0;">લાઈવ ટેસ્ટ સમાપ્ત</h2>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:16px;">
          આ ટેસ્ટનો સમય પૂરો થઈ ગયો છે. હવે તમે તમારું પરિણામ અને જવાબો જોઈ શકો છો.
        </p>
        <button class="btn-primary btn-full" id="live-result-btn">પરિણામ જુઓ</button>
      </section>
    `;
    container.querySelector('#live-result-btn')?.addEventListener('click', () => navigate('#/live/result'));
  };

  await draw();
  lobbyTimer = setInterval(draw, 5000);
}
