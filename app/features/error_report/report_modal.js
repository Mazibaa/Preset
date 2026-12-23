import { APP_CONFIG } from '../../core/config.js';
import { submitErrorReport } from './report_service.js';
import { showToast } from '../../core/security.js';

export function openReportModal(question) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const checksHtml = APP_CONFIG.reportOptions
    .map((label, idx) => `
      <label class="report-check-item">
        <input type="checkbox" class="report-reason-cb" value="${label}" id="rep_cb_${idx}" />
        <span>${label}</span>
      </label>
    `).join('');

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="report-modal-overlay">
      <div class="modal-box">
        <div class="modal-header">
          <span class="modal-title">ભૂલ જણાવો</span>
          <button class="modal-close" id="report-close-btn">✕</button>
        </div>

        <div class="report-check-list">
          ${checksHtml}
        </div>

        <textarea id="report-detail-input" class="report-textarea" placeholder="વધુ માહિતી દાખલ કરો"></textarea>

        <button class="btn-primary btn-full" id="report-submit-btn">મોકલો</button>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('report-close-btn')?.addEventListener('click', close);

  document.getElementById('report-submit-btn')?.addEventListener('click', async () => {
    const selected = [...document.querySelectorAll('.report-reason-cb:checked')].map((cb) => cb.value);
    const detail = document.getElementById('report-detail-input')?.value.trim() || '';

    if (selected.length === 0 && !detail) {
      showToast('કૃપા કરી ઓછામાં ઓછું એક કારણ પસંદ કરો');
      return;
    }

    await submitErrorReport({
      questionId: question?.id || 'unknown',
      reasons: selected,
      detail
    });

    close();
    showToast('આપનો રિપોર્ટ મોકલાયો. આભાર!');
  });
}
