pyq-exam-app/
│
├── .github/
│   └── workflows/
│       ├── build-android.yml        # Repo data pack karke APK + AAB (Play Store) auto-build & sign
│       ├── deploy-worker.yml        # Cloudflare Worker auto-deploy on push
│       ├── deploy-web.yml           # Cloudflare Pages / GitHub Pages par app/ auto-deploy (Browser test)
│       └── sync-question-data.yml   # Naye questions validate + chunk/base pack auto-build
│
├── android/                         # Capacitor / Native Android shell
│   ├── app/build.gradle
│   └── app/src/main/
│       ├── AndroidManifest.xml
│       └── java/.../
│           ├── MainActivity.java            # FLAG_SECURE + WebView setup
│           ├── BillingBridge.java           # Google Play Billing native bridge
│           └── SecurityBridge.java          # Screenshot/Copy block native hooks
│
├── app/                             # Mobile App + PWA Source (Browser + APK dono)
│   ├── index.html                           # Entry page
│   ├── manifest.webmanifest                 # PWA install + icons + theme
│   ├── sw.js                                # Service Worker (offline cache + chunk update)
│   ├── main.js                              # App bootstrap, initial sync, theme load
│   │
│   ├── assets/
│   │   ├── fonts/NotoSansGujarati/
│   │   ├── icons/                           # App + PWA icons
│   │   ├── base_db/                         # Base offline question pack (SQLite/JSON)
│   │   └── privacy_policy.html
│   │
│   ├── styles/
│   │   ├── theme.css                        # Light/Dark tokens
│   │   ├── global.css                       # Responsive + user-select:none / copy block
│   │   └── components.css                   # Cards, modals, pagination, palette
│   │
│   ├── core/
│   │   ├── config.js                        # API URLs, AdMob IDs, app version, feature flags
│   │   ├── router.js                        # Screen navigation
│   │   ├── network_monitor.js               # Online/Offline banner + online-only action popup
│   │   ├── security.js                      # Anti-copy, long-press block, screenshot trigger
│   │   └── time_sync.js                     # Server time vs local monotonic time (Live Test)
│   │
│   ├── db/
│   │   ├── local_db.js                      # SQLite/IndexedDB wrapper
│   │   ├── question_repo.js                 # Filter, search, pagination, random mock queries
│   │   ├── test_session_repo.js             # Active mock/live session state + resume
│   │   ├── attempt_history_repo.js          # Har attempt snapshot + score + subject stats
│   │   └── sync_manager.js                  # 1-2MB chunk download + merge + manifest check
│   │
│   ├── features/
│   │   ├── auth/
│   │   │   ├── profile_screen.js            # Name, Email, Phone view/edit
│   │   │   └── auth_service.js              # Cloud D1 sync + offline backup
│   │   │
│   │   ├── question_bank/
│   │   │   ├── search_filter_screen.js      # Board, Year, Exam, Subject, Topic, Subtopic
│   │   │   ├── question_card.js             # Original PYQ card (no shuffle)
│   │   │   ├── pagination.js                # 1-50, 51-100... + floating badge
│   │   │   └── bookmark_manager.js          # R★ bookmark + flagged
│   │   │
│   │   ├── error_report/
│   │   │   ├── report_modal.js              # 10 checkboxes + detail textbox
│   │   │   └── report_service.js            # Worker ko bhejna + offline queue
│   │   │
│   │   ├── mock_test/
│   │   │   ├── mock_setup_screen.js         # Total Qs, Subject/Topic add, Timer, Marking
│   │   │   ├── shuffle_engine.js            # Fisher-Yates option shuffle + option_id mapping
│   │   │   ├── test_player_screen.js        # Timer, palette, auto-save, auto-submit
│   │   │   ├── test_result_screen.js        # Score, accuracy, analysis
│   │   │   └── mock_generator.js            # Random selection + availability validation
│   │   │
│   │   ├── printable_test/
│   │   │   ├── printable_setup_screen.js    # Topic add + count edit/delete + validation
│   │   │   └── pdf_generator.js             # PDF (paper + answer key)
│   │   │
│   │   ├── live_test/
│   │   │   ├── live_config.json             # [NEW] ON/OFF toggle + schedule + paper/answer refs
│   │   │   ├── live_banner.js               # Home banner/countdown (only if enabled)
│   │   │   ├── live_lobby_screen.js         # [NEW] "જોઈન લાઈવ ટેસ્ટ" + remaining time + Join button
│   │   │   ├── live_lock_manager.js         # Server time lock, decrypt key, fixed window
│   │   │   ├── live_player_screen.js        # Live exam UI (ads OFF, strict timer, auto-submit)
│   │   │   └── live_result_rank.js          # Answer key unlock, result, rank
│   │   │
│   │   ├── progress/                        # [NEW]
│   │   │   ├── progress_screen.js           # Overall Progress Card + advice + weak subjects
│   │   │   ├── progress_analyzer.js         # Accuracy %, weak subject ranking, tips
│   │   │   └── attempt_review_screen.js     # Purane attempt ka frozen paper + answers review
│   │   │
│   │   ├── subscription/
│   │   │   ├── paywall_screen.js            # "તમારી મર્યાદા પૂરી થઈ ગઈ છે" + plan
│   │   │   ├── billing_service.js           # Play Billing / Web mock purchase
│   │   │   ├── entitlement_manager.js       # D1 status -> premium unlock
│   │   │   └── premium_gate.js              # Central limit/feature gate
│   │   │
│   │   └── ads/
│   │       ├── ad_policy_engine.js          # Smart rules: premium=0, test=OFF, low freq
│   │       └── ad_manager.js                # AdMob Banner/Interstitial/Rewarded wrapper
│
├── worker/                          # Cloudflare Worker Backend
│   ├── wrangler.toml                        # D1 + R2/KV bindings
│   ├── schema.sql                           # Tables: users, subscriptions, live_configs, live_attempts, reports, history_summary
│   └── src/
│       ├── index.js                         # Router + CORS + rate limit
│       ├── routes/
│       │   ├── user_routes.js               # Profile save/fetch
│       │   ├── sync_routes.js               # Manifest + chunk URLs / delta info
│       │   ├── subscription_routes.js       # /verify-purchase, /status, /webhook/google-play
│       │   ├── live_routes.js               # /live/config (toggle+time), /live/unlock-key, /live/answer-key, /live/submit, /live/rank
│       │   ├── report_routes.js             # Error reports receive
│       │   └── history_routes.js            # [NEW] Attempt summary cloud backup/sync
│       └── services/
│           ├── google_play_auth.js          # Service Account verify + 3-day acknowledge
│           ├── crypto_service.js            # Live paper encrypt/decrypt token
│           ├── live_config_service.js       # [NEW] On/Off + schedule management
│           └── limit_service.js             # Free quota + premium check
│
├── data-tools/                      # Data Scripts + Local Testing
│   ├── paper_to_json.js                     # Paper -> Structured JSON MCQ
│   ├── build_base_pack.js                   # Base offline pack builder
│   ├── build_delta_chunk.js                 # Incremental chunk + manifest builder
│   ├── validate_questions.js                # Format/duplicate check
│   ├── sample_questions.json                # Dummy Gujarati questions
│   ├── sample_manifest.json                 # Mock sync manifest
│   └── mock_api_server.js                   # Local mock API server
│
├── data/                            # Actual Content Repository (GitHub-backed)
│   ├── pyq/                                 # Subject/exam/year-wise PYQ question files
│   └── live_tests/                          # [NEW] Live test papers + answer keys (encrypted/JSON)
│
└── docs/
    ├── architecture.md
    ├── subscription_flow.md
    └── admin_mobile_guide.md                # Mobile se paper/live-test toggle + APK release guide
