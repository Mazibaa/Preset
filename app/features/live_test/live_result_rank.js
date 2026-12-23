import { getAllTestSessions } from '../../db/test_session_repo.js';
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
  const session = (await getAllTestSessions()).find((x) => x.type === 'live' && x.testId === config.test_id && x.status === 'completed');
  if (state === 'ENDED' && session && Object.keys(answerMap).length) {
    const frozen = session.questions.map((q) => {
      const selectedOptionId = session.answers[q.id] || null;
      const correctOptionId = answerMap[q.id];
      return { questionId: q.id, questionText: q.questionText, subject: q.subject || 'સામાન્ય', sourceLabel: q.sourceLabel || '',
        shuffledOptions: session.shuffledCache[q.id].shuffledOptions, selectedOptionId, correctOptionId,
        isCorrect: selectedOptionId === correctOptionId, explanation: '' };
    });
    const c = frozen.filter((q) => q.isCorrect).length;
    const w = frozen.filter((q) => q.selectedOptionId && !q.isCorrect).length;
    const bySubject = {};
    frozen.forEach((q) => {
      const b = (bySubject[q.subject] ||= { subject: q.subject, total: 0, correct: 0, wrong: 0 });
      b.total++;
      if (q.isCorrect) b.correct++; else if (q.selectedOptionId) b.wrong++;
    });
    await saveAttemptSnapshot({ id: `att_live_${config.test_id}`, type: 'live', title: config.title, createdAt: session.submittedAt,
      totalQuestions: frozen.length, correctCount: c, wrongCount: w, unattemptedCount: frozen.length - c - w,
      score: c - w * 0.25, accuracy: c + w ? Math.round((c / (c + w)) * 100) : 0,
      subjectBreakdown: Object.values(bySubject), frozenQuestions: frozen });
  }
  const attempts = await getAllAttempts();
  const latestLive = attempts.find((a) => a.id === `att_live_${config.test_id}`);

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

  if (state === 'ENDED' && config.show_leaderboard) {
    fetch(`${APP_CONFIG.apiBaseUrl}/api/live/rank?test_id=${encodeURIComponent(config.test_id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ ranks }) => {
        const better = ranks.filter((r) => r.score > score).length;
        const mine = latestLive ? `તમારો ક્રમ: ${better >= 50 ? '50+' : better + 1}` : '';
        container.querySelector('#live-back-home')?.insertAdjacentHTML('beforebegin',
          `<section class="profile-card"><h3>🏆 લીડરબોર્ડ</h3><p><strong>${mine}</strong></p><ol style="margin-left:20px;">${ranks.slice(0, 10).map((r) => `<li>${Number(r.score)} ગુણ</li>`).join('')}</ol></section>`);
      })
      .catch(() => {});
  }

  container.querySelector('#live-back-home')?.addEventListener('click', () => navigate('#/pyq'));
}
