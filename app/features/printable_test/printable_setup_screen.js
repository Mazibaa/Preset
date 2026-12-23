import { ensureSeedQuestions, getAllQuestions, getFilterMetadata } from '../../db/question_repo.js';
import { validateTopicAvailability, generateMockPaper } from '../mock_test/mock_generator.js';
import { generatePrintablePaper } from './pdf_generator.js';
import { showToast } from '../../core/security.js';
import { checkFeatureGate } from '../subscription/premium_gate.js';

const printState = {
  totalQuestions: 20,
  items: [], // [{ subject, topic, subtopic, count, label }]
  picker: { subject: 'બધા', topic: 'બધા', subtopic: 'બધા' }
};

export async function renderPrintableSetupScreen(container) {
  await ensureSeedQuestions();
  const allQuestions = await getAllQuestions();
  const meta = getFilterMetadata(allQuestions);

  container.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
      <h2 style="font-size:1.05rem; font-weight:700;">પ્રિન્ટેબલ મોકટેસ્ટ તૈયાર કરો</h2>
      <button id="print-cancel-btn" style="background:transparent; border:none; color:var(--text-secondary); font-weight:600;">Cancel ✕</button>
    </div>

    <section class="profile-card">
      <div style="font-size:0.92rem; font-weight:600; margin-bottom:8px;">કુલ પ્રશ્નો</div>
      <div class="stepper-box">
        <button class="stepper-btn" id="p-q-minus">−</button>
        <span class="stepper-val" id="p-q-total">${printState.totalQuestions}</span>
        <button class="stepper-btn" id="p-q-plus">+</button>
      </div>
    </section>

    <section class="profile-card">
      <div style="font-size:0.92rem; font-weight:600; margin-bottom:8px;">પ્રિન્ટેબલ મોકટેસ્ટ માટે વિષય પસંદ કરો</div>
      <div class="filter-grid" style="margin-bottom:8px;">
        <button class="filter-chip" id="p-pick-subject"><span>${printState.picker.subject || 'વિષય'}</span><span>›</span></button>
        <button class="filter-chip" id="p-pick-topic"><span>${printState.picker.topic || 'ટોપિક'}</span><span>›</span></button>
        <button class="filter-chip" id="p-pick-subtopic"><span>${printState.picker.subtopic || 'સબટોપિક'}</span><span>›</span></button>
      </div>

      <div style="display:flex; justify-content:flex-end; margin-bottom:10px;">
        <button id="p-add-btn" style="background:#1E3A5F; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-weight:600;">
          વધુ ઉમેરો
        </button>
      </div>

      <div id="p-items-list"></div>
    </section>

    <button class="btn-primary btn-full" id="download-pdf-btn" style="padding:14px;">
      ટેસ્ટને PDF સ્વરૂપે ડાઉનલોડ કરો
    </button>
  `;

  const renderItems = () => {
    const box = container.querySelector('#p-items-list');
    box.innerHTML = '';
    printState.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'profile-field';
      row.style.marginBottom = '8px';
      row.innerHTML = `
        <span style="font-size:0.88rem; flex:1;">${idx + 1} ${item.label}</span>
        <button data-del="${idx}" style="background:transparent;border:none;color:var(--danger);margin-right:8px;font-size:1rem;">✕</button>
        <span style="font-weight:700; margin-right:6px;">${item.count}</span>
        <button data-edit="${idx}" style="background:transparent;border:none;color:var(--primary);">✏️</button>
      `;
      row.querySelector('[data-del]')?.addEventListener('click', () => {
        printState.items.splice(idx, 1);
        renderItems();
      });
      row.querySelector('[data-edit]')?.addEventListener('click', () => {
        const val = prompt('પ્રશ્નોની સંખ્યા બદલો:', item.count);
        if (val && !isNaN(Number(val)) && Number(val) > 0) {
          printState.items[idx].count = Number(val);
          renderItems();
        }
      });
      box.appendChild(row);
    });
  };

  const openPicker = (field, label, options) => {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="modal-header">
            <span class="modal-title">${label} પસંદ કરો</span>
            <button class="modal-close" id="p-x">✕</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${options.map((o) => `
              <button class="theme-choice ${printState.picker[field] === o ? 'active' : ''}" data-v="${o}">${o}</button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('p-x').addEventListener('click', () => modalRoot.innerHTML = '');
    modalRoot.querySelectorAll('[data-v]').forEach((btn) => {
      btn.addEventListener('click', () => {
        printState.picker[field] = btn.getAttribute('data-v');
        modalRoot.innerHTML = '';
        renderPrintableSetupScreen(container);
      });
    });
  };

  container.querySelector('#p-pick-subject')?.addEventListener('click', () => openPicker('subject', 'વિષય', meta.subject));
  container.querySelector('#p-pick-topic')?.addEventListener('click', () => openPicker('topic', 'ટોપિક', meta.topic));
  container.querySelector('#p-pick-subtopic')?.addEventListener('click', () => openPicker('subtopic', 'સબટોપિક', meta.subtopic));

  container.querySelector('#p-add-btn')?.addEventListener('click', () => {
    const { subject, topic, subtopic } = printState.picker;
    const label = [subject, topic, subtopic].filter(Boolean).join(' / ') || 'બધા પ્રશ્નો';
    printState.items.push({
      subject, topic, subtopic,
      count: printState.totalQuestions,
      label
    });
    renderItems();
  });

  container.querySelector('#p-q-minus')?.addEventListener('click', () => {
    printState.totalQuestions = Math.max(1, printState.totalQuestions - 5);
    container.querySelector('#p-q-total').textContent = printState.totalQuestions;
  });
  container.querySelector('#p-q-plus')?.addEventListener('click', () => {
    printState.totalQuestions += 5;
    container.querySelector('#p-q-total').textContent = printState.totalQuestions;
  });

  container.querySelector('#print-cancel-btn')?.addEventListener('click', () => history.back());

  container.querySelector('#download-pdf-btn')?.addEventListener('click', async () => {
    const gateOk = await checkFeatureGate('printable_pdf');
    if (!gateOk) return;

    const selections = printState.items.length > 0
      ? printState.items
      : [{ subject: 'બધા', topic: 'બધા', subtopic: 'બધા', count: printState.totalQuestions, label: 'બધા પ્રશ્નો' }];

    const avail = validateTopicAvailability(allQuestions, selections, printState.totalQuestions);
    if (!avail.enough) {
      showToast(`ક્ષમા કરો : ફક્ત ${avail.totalAvailable} પ્રશ્નો જ ઉપલબ્ધ છે, કૃપા કરી સંખ્યા ઓછી કરો.`);
      return;
    }

    const generated = generateMockPaper(allQuestions, selections, printState.totalQuestions);
    await generatePrintablePaper(generated.questions, {
      title: 'સામાન્ય જ્ઞાન / રમત ગમત / સ્વીમીંગ',
      includeAnswerKey: true
    });
  });

  renderItems();
}
