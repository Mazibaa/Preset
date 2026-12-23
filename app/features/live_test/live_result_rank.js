import { getLiveState, fetchLiveAnswerKey } from './live_lock_manager.js';
import { getAllAttempts, saveAttemptSnapshot } from '../../db/attempt_history_repo.js';
import { isAnswerCorrect } from '../mock_test/shuffle_engine.js';
import { APP_CONFIG } from '../../core/config.js';
import { navigate } from '../../core/router.js';

export async function renderLiveResultScreen(container) {
  const { state, config } = await getLiveState();
  if (state === 'DISABLED') {
    container.innerHTML = `<div class="empty-state">લાઈવ ટેસ્ટ માહિતી ઉપલબ્ધ નથી.</div>`;
    return;
  }

  const answerKeyData = await fetchLiveAnswerKey(config);
  const answerMap = answerKeyData.answers || {};
  const attempts = await getAllAttempts();
  const latestLive = attempts.find((a) => a.type === 'live');

  let correct = 0;
  let wrong = 0;
  let score = 0;
  let accuracy = 0;
  let total = 0;

  if (latestLive) {
    correct = latestLive.correctCount || 0;
    wrong = latestLive.wrongCount || 0;
    score = latestLive.score || 0;
    accuracy = latestLive.accuracy || 0;
    total = latestLive.totalQuestions || 0;
  }

  container.innerHTML = `
    <section class="profile-card" style="text-align:center;">
      <div style="font-size:0.85rem; color:var(--text-muted);">લાઈવ ટેસ્ટ પરિણામ</div>
      <h2 style="font-size:1.1rem; margin:6px 0;">${config.title || 'લાઈવ ટેસ્ટ'}</h2>
      <div style="font-size:2.2rem; font-weight:800; color:var(--primary); margin:8px 0;">
        ${score}
      </div>
      <div style="font-size:0.88rem; color:var(--text-secondary);">
        સાચા: ${correct} | ખોટા: ${wrong} | એક્યુરેસી: ${accuracy}%
      </div>
    </section>

    <section class="profile-card">
      <h3 style="font-size:0.95rem; margin-bottom:8px;">ઉત્તર કી સ્થિતિ</h3>
      <p style="font-size:0.88rem; color:var(--text-secondary);">
        ${state === 'ENDED' ? 'ઉત્તર કી અનલોક છે. તમે તમારા જવાબોની સમીક્ષા કરી શકો છો.' : 'ટેસ્ટ સમાપ્ત થયા પછી ઉત્તર કી સંપૂર્ણપણે અનલોક થશે.'}
      </p>
    </section>

    <button class="btn-primary btn-full" id="live-back-home">મુખ્ય પેજ પર જાઓ</button>
  `;

  container.querySelector('#live-back-home')?.addEventListener('click', () => navigate('#/pyq'));
}
