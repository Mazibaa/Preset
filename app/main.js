import { renderLiveBanner } from './features/live_test/live_banner.js';
import { refreshEntitlementFromServer } from './features/subscription/entitlement_manager.js';
import { APP_CONFIG } from './core/config.js';
import { initSecurity, showToast } from './core/security.js';
import { initNetworkMonitor } from './core/network_monitor.js';
import { initRouter, registerRoute, navigate } from './core/router.js';
import { syncServerTime } from './core/time_sync.js';
import { ensureSeedQuestions, getAllQuestions } from './db/question_repo.js';
import { checkAndSyncUpdates } from './db/sync_manager.js';
import { renderSearchFilterScreen } from './features/question_bank/search_filter_screen.js';
import { renderProfileScreen } from './features/auth/profile_screen.js';
import { renderMockSetupScreen } from './features/mock_test/mock_setup_screen.js';
import { renderMockPlayerScreen } from './features/mock_test/test_player_screen.js';
import { renderMockResultScreen } from './features/mock_test/test_result_screen.js';
import { renderPrintableSetupScreen } from './features/printable_test/printable_setup_screen.js';
import { renderLiveLobbyScreen } from './features/live_test/live_lobby_screen.js';
import { renderLivePlayerScreen } from './features/live_test/live_player_screen.js';
import { renderLiveResultScreen } from './features/live_test/live_result_rank.js';
import { renderProgressScreen } from './features/progress/progress_screen.js';
import { renderAttemptReviewScreen } from './features/progress/attempt_review_screen.js';
import { renderPaywallScreen } from './features/subscription/paywall_screen.js';
import { mountBannerAd, maybeShowInterstitial } from './features/ads/ad_manager.js';
import { createQuestionCardElement } from './features/question_bank/question_card.js';
import { getBookmarkedIds, toggleBookmark } from './features/question_bank/bookmark_manager.js';
import { openReportModal } from './features/error_report/report_modal.js';

export function getSavedTheme() {
  return localStorage.getItem(APP_CONFIG.themeStorageKey) || 'light';
}

function resolveTheme(choice) {
  if (choice === 'system') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return choice === 'dark' ? 'dark' : 'light';
}

export function applyTheme(choice) {
  localStorage.setItem(APP_CONFIG.themeStorageKey, choice);
  const resolved = resolveTheme(choice);
  document.documentElement.setAttribute('data-theme', resolved);
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.textContent = resolved === 'dark' ? '☀️' : '🌙';
}

async function renderBookmarksScreen(container) {
  await ensureSeedQuestions();
  const all = await getAllQuestions();
  const savedIds = await getBookmarkedIds();
  const bookmarked = all.filter((q) => savedIds.has(q.id));

  if (bookmarked.length === 0) {
    container.innerHTML = `<div class="empty-state"><div style="font-size:2rem;">★</div><p>હજી સુધી કોઈ પ્રશ્ન બુકમાર્ક કરેલો નથી.</p></div>`;
    return;
  }

  container.innerHTML = `<div id="bookmarks-list"></div>`;
  const list = container.querySelector('#bookmarks-list');
  bookmarked.forEach((q, idx) => {
    const card = createQuestionCardElement(
      q, idx + 1, true,
      async (qid) => { await toggleBookmark(qid); renderBookmarksScreen(container); return false; },
      (questionObj) => openReportModal(questionObj)
    );
    list.appendChild(card);
  });
}

async function bootstrap() {
  applyTheme(getSavedTheme());
  initSecurity();
  initNetworkMonitor();

  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    const current = resolveTheme(localStorage.getItem(APP_CONFIG.themeStorageKey) || 'light');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
  document.getElementById('menu-btn')?.addEventListener('click', () => navigate('#/profile'));

  document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-route')));
  });

  // Existing Routes
  registerRoute('#/pyq', async (view) => {
    await renderSearchFilterScreen(view);
    // Quick action bar for Mock & Printable setup
    const actionBar = document.createElement('div');
    actionBar.style.cssText = 'display:flex; gap:8px; margin-bottom:10px;';
    actionBar.innerHTML = `
      <button class="btn-primary" id="go-mock-btn" style="flex:1;">📝 ઓનલાઇન મોકટેસ્ટ</button>
      <button class="btn-primary" id="go-print-btn" style="flex:1; background:var(--bg-card-header);">🖨 પ્રિન્ટેબલ PDF</button>
    `;
    actionBar.querySelector('#go-mock-btn')?.addEventListener('click', () => navigate('#/mock/setup'));
    actionBar.querySelector('#go-print-btn')?.addEventListener('click', () => navigate('#/printable/setup'));
    view.prepend(actionBar);
    renderLiveBanner(view);
    mountBannerAd(view, 'pyq_list');
  });

  registerRoute('#/bookmarks', renderBookmarksScreen);
  registerRoute('#/progress', async (view) => {
    await renderProgressScreen(view);
    mountBannerAd(view, 'progress');
  });
  registerRoute('#/profile', async (view) => {
    await renderProfileScreen(view);
    mountBannerAd(view, 'profile');
  });

  // Mock Test Routes
  registerRoute('#/mock/setup', renderMockSetupScreen);
  registerRoute('#/printable/setup', renderPrintableSetupScreen);

  // Progress Review Route
  registerRoute('#/progress/review', async (view) => {
    const id = window.location.hash.split('/')[3];
    await renderAttemptReviewScreen(view, id);
  });

  // Paywall Screen
  registerRoute('#/subscription', renderPaywallScreen);

  // Dynamic Routes inside initRouter callback
  initRouter((activeRoute, view) => {
    document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-route') === activeRoute);
    });
    if (!activeRoute.startsWith('#/pyq')) {
      document.getElementById('floating-q-counter')?.remove();
    }

    // Dynamic hash handlers
    if (activeRoute.startsWith('#/mock/player/')) {
      const sid = activeRoute.split('/').pop();
      renderMockPlayerScreen(view, sid);
    } else if (activeRoute.startsWith('#/mock/result/')) {
      const sid = activeRoute.split('/').pop();
      renderMockResultScreen(view, sid);
      maybeShowInterstitial('result');
    } else if (activeRoute === '#/live/lobby') {
      renderLiveLobbyScreen(view);
    } else if (activeRoute.startsWith('#/live/player/')) {
      const sid = activeRoute.split('/').pop();
      renderLivePlayerScreen(view, sid);
    } else if (activeRoute === '#/live/result') {
      renderLiveResultScreen(view);
    }
  });

  // Apply subject filter event from Progress Screen
  window.addEventListener('pyq:apply-subject-filter', (e) => {
    const subj = e.detail?.subject;
    if (subj) {
      navigate('#/pyq');
      setTimeout(() => {
        renderSearchFilterScreen(document.getElementById('app-view'), { subject: subj, page: 1 });
      }, 120);
    }
  });

  await ensureSeedQuestions();
  syncServerTime();
  refreshEntitlementFromServer();
  if (navigator.onLine && !APP_CONFIG.useMockApi) {
    checkAndSyncUpdates().catch(() => {});
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

bootstrap();
