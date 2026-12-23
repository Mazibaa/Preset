import { APP_CONFIG } from './core/config.js';
import { initSecurity, showToast } from './core/security.js';
import { initNetworkMonitor } from './core/network_monitor.js';
import { initRouter, registerRoute, navigate, getCurrentRoute } from './core/router.js';
import { syncServerTime } from './core/time_sync.js';
import { ensureSeedQuestions } from './db/question_repo.js';
import { checkAndSyncUpdates } from './db/sync_manager.js';
import { renderSearchFilterScreen } from './features/question_bank/search_filter_screen.js';
import { renderProfileScreen } from './features/auth/profile_screen.js';
import { getAllQuestions } from './db/question_repo.js';
import { createQuestionCardElement } from './features/question_bank/question_card.js';
import { getBookmarkedIds, toggleBookmark } from './features/question_bank/bookmark_manager.js';
import { openReportModal } from './features/error_report/report_modal.js';
import { getAllAttempts, computeProgressSummary } from './db/attempt_history_repo.js';

/* ================= THEME MANAGEMENT ================= */
export function getSavedTheme() {
  return localStorage.getItem(APP_CONFIG.themeStorageKey) || 'light';
}

function resolveTheme(choice) {
  if (choice === 'system') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return choice === 'dark' ? 'dark' : 'light';
}

export function applyTheme(choice) {
  localStorage.setItem(APP_CONFIG.themeStorageKey, choice);
  const resolved = resolveTheme(choice);
  document.documentElement.setAttribute('data-theme', resolved);

  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.textContent = resolved === 'dark' ? '☀️' : '🌙';
  }
}

/* ================= BOOKMARKS SCREEN ================= */
async function renderBookmarksScreen(container) {
  await ensureSeedQuestions();
  const all = await getAllQuestions();
  const savedIds = await getBookmarkedIds();
  const bookmarked = all.filter((q) => savedIds.has(q.id));

  if (bookmarked.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div style="font-size: 2rem;">★</div>
        <p>હજી સુધી કોઈ પ્રશ્ન બુકમાર્ક કરેલો નથી.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `<div id="bookmarks-list"></div>`;
  const list = container.querySelector('#bookmarks-list');

  bookmarked.forEach((q, idx) => {
    const card = createQuestionCardElement(
      q,
      idx + 1,
      true,
      async (qid) => {
        const active = await toggleBookmark(qid);
        renderBookmarksScreen(container);
        return active;
      },
      (questionObj) => openReportModal(questionObj)
    );
    list.appendChild(card);
  });
}

/* ================= PROGRESS SCREEN (Skeleton Ready) ================= */
async function renderProgressScreen(container) {
  const attempts = await getAllAttempts();
  const summary = computeProgressSummary(attempts);

  container.innerHTML = `
    <section class="profile-card">
      <h2 style="font-size: 1.1rem; margin-bottom: 10px;">📊 પ્રોગ્રેસ કાર્ડ</h2>
      <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 12px;">
        <div class="profile-field" style="margin:0; flex-direction:column; align-items:flex-start;">
          <span style="font-size:0.8rem; color:var(--text-muted);">કુલ ટેસ્ટ</span>
          <strong>${summary.totalTests}</strong>
        </div>
        <div class="profile-field" style="margin:0; flex-direction:column; align-items:flex-start;">
          <span style="font-size:0.8rem; color:var(--text-muted);">એક્યુરેસી</span>
          <strong>${summary.accuracy}%</strong>
        </div>
      </div>
      <p style="font-size: 0.92rem; color: var(--text-secondary);">${summary.advice}</p>
    </section>
  `;
}

/* ================= BOOTSTRAP ================= */
async function bootstrap() {
  // 1. Theme init
  applyTheme(getSavedTheme());

  // 2. Security & Network
  initSecurity();
  initNetworkMonitor();

  // 3. Header & Bottom Nav Events
  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    const current = resolveTheme(localStorage.getItem(APP_CONFIG.themeStorageKey) || 'light');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('menu-btn')?.addEventListener('click', () => {
    navigate('#/profile');
  });

  document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const route = btn.getAttribute('data-route');
      navigate(route);
    });
  });

  // 4. Routes
  registerRoute('#/pyq', (view) => renderSearchFilterScreen(view));
  registerRoute('#/bookmarks', (view) => renderBookmarksScreen(view));
  registerRoute('#/progress', (view) => renderProgressScreen(view));
  registerRoute('#/profile', (view) => renderProfileScreen(view));

  initRouter((activeRoute) => {
    document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-route') === activeRoute);
    });
    // Remove floating counter when leaving PYQ screen
    if (activeRoute !== '#/pyq') {
      document.getElementById('floating-q-counter')?.remove();
    }
  });

  // 5. Seed local DB + background sync
  await ensureSeedQuestions();
  syncServerTime();
  if (navigator.onLine && !APP_CONFIG.useMockApi) {
    checkAndSyncUpdates().catch(() => {});
  }

  // 6. Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('SW registration failed:', err);
    });
  }
}

bootstrap();
