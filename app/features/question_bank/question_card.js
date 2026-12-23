export function createQuestionCardElement(question, displayNumber, isSaved, onBookmarkClick, onReportClick) {
  const card = document.createElement('article');
  card.className = 'question-card';
  card.dataset.qid = question.id;

  const optionsHtml = (question.options || [])
    .map((opt) => `
      <div class="q-option">
        <span class="q-option-key">${opt.key}</span>
        <span class="q-option-text">${opt.text}</span>
      </div>
    `).join('');

  card.innerHTML = `
    <div class="q-card-header">
      <span class="q-number-title">પ્રશ્ન ${displayNumber}</span>
      <div class="q-actions">
        <button class="q-action-btn bookmark-btn ${isSaved ? 'active' : ''}" title="બુકમાર્ક કરો">
          R★
        </button>
        <button class="q-action-btn report-btn" title="ભૂલ જણાવો">
          ⚑
        </button>
      </div>
    </div>
    <div class="q-body">
      <div class="q-source-tag">${question.sourceLabel || `${question.exam} - ${question.year}`}</div>
      <div class="q-text">${question.questionText}</div>
      <div class="q-options">
        ${optionsHtml}
      </div>
    </div>
  `;

  const bookmarkBtn = card.querySelector('.bookmark-btn');
  bookmarkBtn?.addEventListener('click', async () => {
    const active = await onBookmarkClick(question.id);
    bookmarkBtn.classList.toggle('active', active);
  });

  const reportBtn = card.querySelector('.report-btn');
  reportBtn?.addEventListener('click', () => {
    onReportClick(question);
  });

  return card;
}
