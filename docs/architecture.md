# Architecture
- Frontend: HTML/CSS/JS PWA (`app/`) + Capacitor Android wrapper (`android/`)
- Offline Base DB: `app/assets/base_db/questions_seed.json` + IndexedDB
- Delta Sync: `manifest.json` + 1-2MB JSON chunks
- Backend: Cloudflare Worker + D1 (users, subscriptions, live_configs, live_attempts, reports)
- Live Test: ON/OFF toggle + server time lock + Lobby Join screen + Answer key unlock post-window
