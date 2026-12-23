const CACHE_NAME = 'pyq-app-shell-v5';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/theme.css',
  './styles/global.css',
  './styles/components.css',
  './main.js',
  './core/config.js',
  './core/user_id.js',
  './core/router.js',
  './core/security.js',
  './core/network_monitor.js',
  './core/time_sync.js',
  './db/local_db.js',
  './db/question_repo.js',
  './db/test_session_repo.js',
  './db/attempt_history_repo.js',
  './db/sync_manager.js',
  './features/auth/profile_screen.js',
  './features/auth/auth_service.js',
  './features/question_bank/search_filter_screen.js',
  './features/question_bank/question_card.js',
  './features/question_bank/pagination.js',
  './features/question_bank/bookmark_manager.js',
  './features/error_report/report_modal.js',
  './features/error_report/report_service.js',
  './assets/base_db/questions_seed.json',
  './assets/icons/icon.svg',
  './features/mock_test/mock_setup_screen.js',
'./features/mock_test/shuffle_engine.js',
'./features/mock_test/test_player_screen.js',
'./features/mock_test/test_result_screen.js',
'./features/mock_test/mock_generator.js',
'./features/printable_test/printable_setup_screen.js',
'./features/printable_test/pdf_generator.js',
'./features/live_test/live_config.json',
'./features/live_test/live_banner.js',
'./features/live_test/live_lobby_screen.js',
'./features/live_test/live_lock_manager.js',
'./features/live_test/live_player_screen.js',
'./features/live_test/live_result_rank.js',
'./features/progress/progress_screen.js',
'./features/progress/progress_analyzer.js',
'./features/progress/attempt_review_screen.js',
'./features/subscription/paywall_screen.js',
'./features/subscription/billing_service.js',
'./features/subscription/entitlement_manager.js',
'./features/subscription/premium_gate.js',
'./features/ads/ad_policy_engine.js',
'./features/ads/ad_manager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Network-first for manifest / API chunks, cache-first for static shell
  if (request.url.includes('/api/') || request.url.includes('manifest.json')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(request, clone));
      }
      return res;
    }))
  );
});
