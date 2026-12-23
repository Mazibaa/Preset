import { ensureSeedQuestions, getAllQuestions, getFilterMetadata } from '../../db/question_repo.js';
import { generateMockPaper, validateTopicAvailability } from './mock_generator.js';
import { saveTestSession } from '../../db/test_session_repo.js';
import { navigate } from '../../core/router.js';
import { showToast } from '../../core/security.js';
import { checkFeatureGate } from '../subscription/premium_gate.js';

const setupState = {
  totalQuestions: 20,
  timerMinutes: 60,
  selections: [], // [{ subject, topic, subtopic, count, label }]
  activePicker: { subject: 'બધા', topic: 'બધા', subtopic: 'બધા' }
};

export async function renderMockSetupScreen(container) {
  await ensureSeedQuestions();
  const allQuestions = await getAllQuestions();
  const meta = getFilterMetadata(allQuestions);

  container.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
      <h2 style="font-size:1.05rem; font-weight:700;">ઓનલાઇન મોકટેસ્ટ તૈયાર કરો</h2>
      <button id="mock-cancel-btn" style="background:transparent; border:none; color:var(--text-secondary); font-weight:600; cursor:pointer;">
        Cancel ✕
      </button>
    </div>

    <section class="profile-card">
      <div style="font-size:0.92rem; font-weight:600; margin-bottom:8px;">કુલ પ્રશ્નો</div>
      <div class="stepper-box">
        <button class="stepper-btn" id="q-minus">−</button>
        <span class="stepper-val" id="q-total-val">${setupState.totalQuestions}</span>
        <button class="stepper-btn" id="q-plus">+</button>
      </div>
    </section>

    <section class="profile-card">
      <div style="font-size:0.92rem; font-weight:600; margin-bottom:8px;">મોકટેસ્ટ માટે વિષય પસંદ કરો</div>
      <div class="filter-grid" style="margin-bottom:8px;">
        <button class="filter-chip" id="pick-subject">
          <span>${setupState.activePicker.subject || 'વિષય'}</span><span>›</span>
        </button>
        <button class="filter-chip" id="pick-topic">
          <span>${setupState.activePicker.topic || 'ટોપિક'}</span><span>›</span>
        </button>
        <button class="filter-chip" id="pick-subtopic">
          <span>${setupState.activePicker.subtopic || 'સબટોપિક'}</span><span>›</span>
        </button>
      </div>

      <div style="display:flex; justify-content:flex-end; margin-bottom:12px;">
        <button id="add-topic-btn" style="background:#1E3A5F; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-weight:600; cursor:pointer;">
          ઉમેરો
        </button>
      </div>

      <div id="selected-topics-list"></div>
    </section>

    <section class="profile-card">
      <div style="font-size:0.92rem; font-weight:600; margin-bottom:8px;">સમય/timer સેટ કરો</div>
      <div class="stepper-box">
        <button class="stepper-btn" id="timer-minus">−</button>
        <span class="stepper-val" id="timer-val">${setupState.timerMinutes} મિનિટ</span>
        <button class="stepper-btn" id="timer-plus">+</button>
      </div>

      <ul style="margin:14px 0 0 18px; font-size:0.86rem; color:var(--text-secondary); line-height:1.8;">
        <li>પ્રત્યેક સાચા જવાબ માટે 1 ગુણ મળશે.</li>
        <li>પ્રત્યેક ખોટા જવાબ માટે 0.25 ગુણ કપાશે.</li>
        <li>ખાલી છોડેલા પ્રશ્નોના ગુણ કપાશે નહીં.</li>
      </ul>
    </section>

    <button class="btn-primary btn-full" id="start-mock-btn" style="padding:14px; font-size:1rem;">
      ઓનલાઇન મોકટેસ્ટ શરૂ કરો
    </button>
  `;

  const renderSelectedList = () => {
    const box = container.querySelector('#selected-topics-list');
    box.innerHTML = '';
    setupState.selections.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'profile-field';
      row.style.marginBottom = '8px';
      row.innerHTML = `
        <span style="font-size:0.88rem;">${idx + 1} ${item.label} (${item.count})</span>
        <button style="background:transparent;border:none;color:var(--danger);font-size:1rem;cursor:pointer;">✕</button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        setupState.selections.splice(idx, 1);
        renderSelectedList();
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
            <button class="modal-close" id="picker-x">✕</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${options.map((o) => `
              <button class="theme-choice ${setupState.activePicker[field] === o ? 'active' : ''}" data-val="${o}">${o}</button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('picker-x').addEventListener('click', () => modalRoot.innerHTML = '');
    modalRoot.querySelectorAll('[data-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setupState.activePicker[field] = btn.getAttribute('data-val');
        modalRoot.innerHTML = '';
        renderMockSetupScreen(container);
      });
    });
  };

  container.querySelector('#pick-subject')?.addEventListener('click', () => openPicker('subject', 'વિષય', meta.subject));
  container.querySelector('#pick-topic')?.addEventListener('click', () => openPicker('topic', 'ટોપિક', meta.topic));
  container.querySelector('#pick-subtopic')?.addEventListener('click', () => openPicker('subtopic', 'સબટોપિક', meta.subtopic));

  container.querySelector('#q-minus')?.addEventListener('click', () => {
    setupState.totalQuestions = Math.max(1, setupState.totalQuestions - 5);
    container.querySelector('#q-total-val').textContent = setupState.totalQuestions;
  });
  container.querySelector('#q-plus')?.addEventListener('click', () => {
    setupState.totalQuestions = Math.min(200, setupState.totalQuestions + 5);
    container.querySelector('#q-total-val').textContent = setupState.totalQuestions;
  });

  container.querySelector('#timer-minus')?.addEventListener('click', () => {
    setupState.timerMinutes = Math.max(5, setupState.timerMinutes - 5);
    container.querySelector('#timer-val').textContent = `${setupState.timerMinutes} મિનિટ`;
  });
  container.querySelector('#timer-plus')?.addEventListener('click', () => {
    setupState.timerMinutes = Math.min(300, setupState.timerMinutes + 5);
    container.querySelector('#timer-val').textContent = `${setupState.timerMinutes} મિનિટ`;
  });

  container.querySelector('#add-topic-btn')?.addEventListener('click', () => {
    const { subject, topic, subtopic } = setupState.activePicker;
    const label = [subject, topic, subtopic].filter(Boolean).join(' / ') || 'બધા પ્રશ્નો';
    setupState.selections.push({
      subject,
      topic,
      subtopic,
      count: setupState.totalQuestions,
      label
    });
    renderSelectedList();
    showToast('વિષય ઉમેરાયો');
  });

  container.querySelector('#mock-cancel-btn')?.addEventListener('click', () => navigate('#/pyq'));

  container.querySelector('#start-mock-btn')?.addEventListener('click', async () => {

    const selections = setupState.selections.length > 0
      ? setupState.selections
      : [{ subject: 'બધા', topic: 'બધા', subtopic: 'બધા', count: setupState.totalQuestions, label: 'બધા પ્રશ્નો' }];

    const avail = validateTopicAvailability(allQuestions, selections, setupState.totalQuestions);
    if (!avail.enough) {
      showToast(`ક્ષમા કરો : ફક્ત ${avail.totalAvailable} પ્રશ્નો જ ઉપલબ્ધ છે, કૃપા કરી સંખ્યા ઓછી કરો.`);
      return;
    }

    const generated = generateMockPaper(allQuestions, selections, setupState.totalQuestions);
    if (generated.shortage) {
      showToast(`ક્ષમા કરો : ફક્ત ${generated.generated} પ્રશ્નો જ ઉપલબ્ધ છે, કૃપા કરી સંખ્યા ઓછી કરો.`);
      return;
    }

    if (!(await checkFeatureGate('mock_test'))) return;

    const session = {
      id: `mock_${Date.now()}`,
      type: 'mock',
      title: 'ઓનલાઇન મોકટેસ્ટ',
      createdAt: new Date().toISOString(),
      durationMinutes: setupState.timerMinutes,
      positiveMark: 1,
      negativeMark: 0.25,
      questions: generated.questions,
      answers: {}, // qid -> optionId
      markedForReview: [],
      currentIndex: 0,
      remainingSeconds: setupState.timerMinutes * 60,
      status: 'in_progress'
    };

    await saveTestSession(session);
    navigate(`#/mock/player/${session.id}`);
  });

  renderSelectedList();
}
