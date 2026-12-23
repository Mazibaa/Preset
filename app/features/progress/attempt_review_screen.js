import { getAllAttempts } from '../../db/attempt_history_repo.js';
import { navigate } from '../../core/router.js';

export async function renderAttemptReviewScreen(container, attemptId) {
  const attempts = await getAllAttempts();
  const attempt = attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    container.innerHTML = `<div class="empty-state">આ પરીક્ષાનો રેકોર્ડ મળ્યો નથી.</div>`;
    return;
  }

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h2 style="font-size:1rem; font-weight:700;">${attempt.title}</h2>
      <button id="back-prog-btn" class="btn-primary" style="padding:6px 10px; font-size:0.82rem;">← પાછળ</button>
    </div>
    <div class="profile-card" style="margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; font-size:0.9rem;">
        <span>ગુણ: <strong>${attempt.score}</strong></span>
        <span>સાચા: ${attempt.correctCount} | ખોટા: ${attempt.wrongCount}</span>
        <span>એક્યુરેસી: ${attempt.accuracy}%</span>
      </div>
    </div>
    <div id="review-list"></div>
  `;

  container.querySelector('#back-prog-btn')?.addEventListener('click', () => navigate('#/progress'));

  const list = container.querySelector('#review-list');
  (attempt.frozenQuestions || []).forEach((fq, idx) => {
    const card = document.createElement('article');
    card.className = 'question-card';

    card.innerHTML = `
      <div class="q-card-header">
        <span class="q-number-title">પ્રશ્ન ${idx + 1}</span>
        <span style="font-size:0.8rem; color:${fq.isCorrect ? '#4ADE80' : '#F87171'};">
          ${fq.isCorrect ? '✓ સાચો' : (fq.selectedOptionId ? '✕ ખોટો' : '— બાકી')}
        </span>
      </div>
      <div class="q-body">
        <div class="q-source-tag">${fq.sourceLabel || fq.subject || ''}</div>
        <div class="q-text">${fq.questionText}</div>
        <div class="q-options">
          ${(fq.shuffledOptions || []).map((opt) => {
            const isCorrect = opt.id === fq.correctOptionId;
            const isSelected = opt.id === fq.selectedOptionId;
            let border = '';
            let tag = '';
            if (isCorrect) { border = 'border-color:var(--success); background:var(--success-soft);'; tag = ' ✓ સાચો જવાબ'; }
            else if (isSelected) { border = 'border-color:var(--danger); background:var(--danger-soft);'; tag = ' ✕ તમારો જવાબ'; }
            return `
              <div class="q-option" style="${border}">
                <span class="q-option-key">${opt.displayKey}</span>
                <span class="q-option-text">${opt.text}${tag}</span>
              </div>
            `;
          }).join('')}
        </div>
        ${fq.explanation ? `
          <div style="margin-top:10px; padding:8px 10px; border-radius:8px; background:var(--primary-soft); font-size:0.86rem;">
            <strong>સમજૂતી:</strong> ${fq.explanation}
          </div>
        ` : ''}
      </div>
    `;
    list.appendChild(card);
  });
}
