# Admin Mobile Guide
1. **Naya Paper Add karna:** GitHub mobile app/browser me `data/pyq/` me JSON add karein.
2. **Base Pack Update:** Actions -> `sync-question-data.yml` run karein.
3. **Live Test ON/OFF:** `app/features/live_test/live_config.json` ya Worker `/api/live/admin/toggle` se `enabled: true/false` aur `start_time_iso`/`end_time_iso` set karein.
4. **APK/AAB Release:** Actions -> `build-android.yml` run karein, artifact se `.apk` aur `.aab` download karein.
