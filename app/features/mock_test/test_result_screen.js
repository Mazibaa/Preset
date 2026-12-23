import { getTestSession } from '../../db/test_session_repo.js';
import { saveAttemptSnapshot } from '../../db/attempt_history_repo.js';
import { shuffleQuestionOptions, isAnswerCorrect } from './shuffle_engine.js';
import { navigate } from '../../core/router.js';

export async function renderMockResultScreen(container, sessionId) {
  const session = await getTestSession(sessionId);
  if (!session) {
    container.innerHTML = `<div class="empty-state">પરિણામ મળ્યું નથી.</div>`;
    return;
  }

  const pos = session.positiveMark ?? 1;
  const neg = session.negativeMark ?? 0.25;

  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  const subjectMap = new Map();
  const frozenQuestions = [];

  session.questions.forEach((q) => {
    const optId = session.answers[q.id] || null;
    const isCorrect = optId ? isAnswerCorrect(q, optId) : false;

    if (!optId) unattemptedCount++;
    else if (isCorrect) correctCount++;
    else wrongCount++;

    const subj = q.subject || 'સામાન્ય';
    const cur = subjectMap.get(subj) || { subject: subj, total: 0, correct: 0, wrong: 0 };
    cur.total++;
    if (isCorrect) cur.correct++;
    else if (optId) cur.wrong++;
    subjectMap.set(subj, cur);

    const shuffledQ = session.shuffledCache?.[q.id] || shuffleQuestionOptions(q);
    frozenQuestions.push({
      questionId: q.id,
      questionText: q.questionText,
      sourceLabel: q.sourceLabel || '',
      subject: subj,
      topic: q.topic || '',
      shuffledOptions: shuffledQ.shuffledOptions,
      selectedOptionId: optId,
      correctOptionId: q.correctOptionId,
      isCorrect,
      explanation: q.explanation || ''
    });
  });

  const score = Number(((correctCount * pos) - (wrongCount * neg)).toFixed(2));
  const attempted = correctCount + wrongCount;
  const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;

  const subjectBreakdown = [...subjectMap.values()].map((s) => ({
    ...s,
    accuracy: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
    wrongPercent: s.total > 0 ? Math.round((s.wrong / s.total) * 100) : 0
  }));

  const attemptId = `att_${session.id}`;
  await saveAttemptSnapshot({
    id: attemptId,
    sessionId: session.id,
    type: session.type || 'mock',
    title: session.title || 'ઓનલાઇન મોકટેસ્ટ',
    createdAt: session.submittedAt || new Date().toISOString(),
    totalQuestions: session.questions.length,
    correctCount,
    wrongCount,
    unattemptedCount,
    score,
    accuracy,
    timeTakenSeconds: session.timeTakenSeconds || 0,
    subjectBreakdown,
    frozenQuestions
  });

  container.innerHTML = `
    <section class="profile-card" style="text-align:center;">
      <div style="font-size:0.9rem; color:var(--text-muted);">કુલ ગુણ</div>
      <div style="font-size:2.3rem; font-weight:800; color:var(--primary); margin:4px 0;">
        ${score}
      </div>
      <div style="font-size:0.9rem; color:var(--text-secondary);">એક્યુરેસી: <strong>${accuracy}%</strong></div>
    </section>

    <section class="profile-card">
      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; text-align:center;">
        <div class="profile-field" style="flex-direction:column; margin:0; color:var(--success);">
          <span style="font-size:0.78rem;">સાચા</span><strong>${correctCount}</strong>
        </div>
        <div class="profile-field" style="flex-direction:column; margin:0; color:var(--danger);">
          <span style="font-size:0.78rem;">ખોટા</span><strong>${wrongCount}</strong>
        </div>
        <div class="profile-field" style="flex-direction:column; margin:0; color:var(--text-muted);">
          <span style="font-size:0.78rem;">બાકી</span><strong>${unattemptedCount}</strong>
        </div>
      </div>
    </section>

    <section class="profile-card">
      <h3 style="font-size:0.98rem; margin-bottom:10px;">વિષય પ્રમાણે વિશ્લેષણ</h3>
      ${subjectBreakdown.map((s) => `
        <div style="margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; font-size:0.88rem;">
            <span>${s.subject}</span>
            <span>${s.correct}/${s.total} (${s.accuracy}%)</span>
          </div>
        </div>
      `).join('')}
    </section>

    <div style="display:flex; gap:10px;">
      <button class="btn-primary btn-full" id="review-attempt-btn">જવાબો જુઓ (Review)</button>
      <button class="btn-primary btn-full" id="go-progress-btn" style="background:var(--bg-card-header);">પ્રોગ્રેસ કાર્ડ</button>
    </div>
  `;

  container.querySelector('#review-attempt-btn')?.addEventListener('click', () => {
    navigate(`#/progress/review/${attemptId}`);
  });
  container.querySelector('#go-progress-btn')?.addEventListener('click', () => {
    navigate('#/progress');
  });
}
