import {
  ensureSeedQuestions,
  getAllQuestions,
  getFilterMetadata,
  queryQuestions
} from '../../db/question_repo.js';
import { APP_CONFIG } from '../../core/config.js';
import { createQuestionCardElement } from './question_card.js';
import { renderPaginationPills, updateFloatingCounter } from './pagination.js';
import { isBookmarked, toggleBookmark } from './bookmark_manager.js';
import { openReportModal } from '../error_report/report_modal.js';

const filterState = {
  search: '',
  board: 'બધા',
  year: 'બધા',
  exam: 'બધા',
  subject: 'બધા',
  topic: 'બધા',
  subtopic: 'બધા',
  page: 1,
  filtersOpen: true
};

export async function renderSearchFilterScreen(container, overrideFilters = null) {
  if (overrideFilters) {
    Object.assign(filterState, overrideFilters, { page: 1 });
  }

  container.innerHTML = `
    <section class="filter-header-bar" id="filter-toggle-bar">
      <span>વિષય પ્રમાણે ફિલ્ટર કરવા અહીં ક્લિક કરો</span>
      <span id="filter-chevron">${filterState.filtersOpen ? '▲' : '▼'}</span>
    </section>

    <div id="filter-panel" class="${filterState.filtersOpen ? '' : 'hidden'}">
      <div class="search-row">
        <input id="pyq-search-input" class="search-input" type="text"
          placeholder="કોઈ પણ શબ્દથી પ્રશ્ન શોધો" value="${filterState.search.replace(/"/g, '&quot;')}" />
        <button id="pyq-search-btn" class="btn-primary">શોધો</button>
      </div>

      <div class="filter-grid" id="filter-grid"></div>

      <button id="generate-questions-btn" class="btn-generate">
        પ્રશ્નો તૈયાર કરો
      </button>
    </div>

    <div class="pagination-row" id="pagination-row"></div>

    <div id="questions-list-container">
      <div class="loader-wrap"><div class="spinner"></div></div>
    </div>
  `;

  const toggleBar = container.querySelector('#filter-toggle-bar');
  const filterPanel = container.querySelector('#filter-panel');
  const chevron = container.querySelector('#filter-chevron');
  toggleBar?.addEventListener('click', () => {
    filterState.filtersOpen = !filterState.filtersOpen;
    filterPanel.classList.toggle('hidden', !filterState.filtersOpen);
    chevron.textContent = filterState.filtersOpen ? '▲' : '▼';
  });

  await ensureSeedQuestions();
  const allQuestions = await getAllQuestions();
  const meta = getFilterMetadata(allQuestions);

  const filterKeys = [
    { key: 'board', label: 'બોર્ડ' },
    { key: 'year', label: 'વર્ષ' },
    { key: 'exam', label: 'પરીક્ષા' },
    { key: 'subject', label: 'વિષય' },
    { key: 'topic', label: 'ટોપિક' },
    { key: 'subtopic', label: 'સબટોપિક' }
  ];

  const renderFilterChips = () => {
    const grid = container.querySelector('#filter-grid');
    grid.innerHTML = '';
    filterKeys.forEach(({ key, label }) => {
      const chip = document.createElement('button');
      chip.className = `filter-chip ${filterState[key] && filterState[key] !== 'બધા' ? 'selected' : ''}`;
      const val = filterState[key] && filterState[key] !== 'બધા' ? filterState[key] : '';
      chip.innerHTML = `
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          ${val || label}
        </span>
        ${val ? '<span class="check">✓</span>' : '<span>›</span>'}
      `;
      chip.addEventListener('click', () => openFilterPicker(key, label, meta[key] || ['બધા']));
      grid.appendChild(chip);
    });
  };

  const openFilterPicker = (key, label, options) => {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box">
          <div class="modal-header">
            <span class="modal-title">${label} પસંદ કરો</span>
            <button class="modal-close" id="picker-close">✕</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${options.map((opt) => `
              <button class="theme-choice ${filterState[key] === opt ? 'active' : ''}"
                data-pick-val="${opt}">
                ${opt}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('picker-close')?.addEventListener('click', () => modalRoot.innerHTML = '');
    modalRoot.querySelectorAll('[data-pick-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterState[key] = btn.getAttribute('data-pick-val');
        filterState.page = 1;
        modalRoot.innerHTML = '';
        renderFilterChips();
      });
    });
  };

  const loadAndRenderQuestions = async () => {
    const listContainer = container.querySelector('#questions-list-container');
    const paginationRow = container.querySelector('#pagination-row');

    listContainer.innerHTML = `<div class="loader-wrap"><div class="spinner"></div></div>`;

    // Small delay for authentic loading feel (Screenshot 3 spinner)
    await new Promise((r) => setTimeout(r, 180));

    const result = await queryQuestions({
      ...filterState,
      pageSize: APP_CONFIG.pageSize
    });

    filterState.page = result.page;

    renderPaginationPills(paginationRow, result.total, result.pageSize, result.page, (newPage) => {
      filterState.page = newPage;
      loadAndRenderQuestions();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    if (result.items.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <div style="font-size: 2rem; margin-bottom: 8px;">🔍</div>
          <div>કોઈ પ્રશ્નો મળ્યા નથી. ફિલ્ટર બદલીને ફરી પ્રયત્ન કરો.</div>
        </div>
      `;
      updateFloatingCounter(container, 0, 0);
      return;
    }

    listContainer.innerHTML = '';

    for (let i = 0; i < result.items.length; i++) {
      const q = result.items[i];
      const globalNum = (result.page - 1) * result.pageSize + i + 1;
      const saved = await isBookmarked(q.id);

      const cardEl = createQuestionCardElement(
        q,
        globalNum,
        saved,
        async (qid) => toggleBookmark(qid),
        (questionObj) => openReportModal(questionObj)
      );
      listContainer.appendChild(cardEl);
    }

    if (container.isConnected) updateFloatingCounter(container, 1, result.items.length);
  };

  // Search events
  container.querySelector('#pyq-search-btn')?.addEventListener('click', () => {
    filterState.search = container.querySelector('#pyq-search-input')?.value || '';
    filterState.page = 1;
    loadAndRenderQuestions();
  });

  container.querySelector('#pyq-search-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      filterState.search = e.target.value || '';
      filterState.page = 1;
      loadAndRenderQuestions();
    }
  });

  container.querySelector('#generate-questions-btn')?.addEventListener('click', () => {
    filterState.search = container.querySelector('#pyq-search-input')?.value || '';
    filterState.page = 1;
    loadAndRenderQuestions();
  });

  renderFilterChips();
  await loadAndRenderQuestions();
}

export function applySubjectFilter(subject) {
  Object.assign(filterState, { search: '', board: 'બધા', year: 'બધા', exam: 'બધા', subject, topic: 'બધા', subtopic: 'બધા', page: 1 });
}

document.addEventListener('scroll', () => {
  const cards = [...document.querySelectorAll('#questions-list-container .question-card')];
  if (!cards.length || !document.getElementById('floating-q-counter')) return;
  let index = 0;
  cards.forEach((card, i) => { if (card.getBoundingClientRect().top < window.innerHeight / 2) index = i; });
  updateFloatingCounter(null, index + 1, cards.length);
}, true);
