import { APP_CONFIG } from '../../core/config.js';
import { getServerNow, syncServerTime } from '../../core/time_sync.js';

let cachedConfig = null;

export async function getLiveConfig(forceRefresh = false) {
  if (!forceRefresh && cachedConfig) return cachedConfig;

  // 1. Try Worker API first
  if (navigator.onLine && !APP_CONFIG.useMockApi) {
    try {
      const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/live/config`, { cache: 'no-store' });
      if (res.ok) {
        cachedConfig = await res.json();
        return cachedConfig;
      }
    } catch (e) {
      console.warn('Live config API failed, falling back local JSON');
    }
  }

  // 2. Fallback local live_config.json
  try {
    const res = await fetch(new URL('./live_config.json', import.meta.url));
    cachedConfig = await res.json();
  } catch (e) {
    cachedConfig = { enabled: false };
  }
  return cachedConfig;
}

export async function getLiveState() {
  const config = await getLiveConfig();
  if (!config || !config.enabled) {
    return { state: 'DISABLED', config, remainingMs: 0 };
  }

  // Ensure server time sync before status check
  await syncServerTime();
  const now = getServerNow();
  const start = new Date(config.start_time_iso).getTime();
  const end = new Date(config.end_time_iso).getTime();

  if (now < start) {
    return { state: 'UPCOMING', config, remainingMs: start - now };
  }
  if (now >= start && now < end) {
    return { state: 'ACTIVE', config, remainingMs: end - now };
  }
  return { state: 'ENDED', config, remainingMs: 0 };
}

export async function unlockLivePaper(config) {
  // Worker se unlock key / paper fetch karo
  if (navigator.onLine && !APP_CONFIG.useMockApi) {
    const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/live/unlock-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test_id: config.test_id })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'લાઈવ ટેસ્ટ અનલોક કરવામાં સમસ્યા આવી');
    }
    const data = await res.json();
    return data.questions || [];
  }

  // Local/dev fallback
  const res = await fetch(new URL('../../../data/live_tests/live_sunday_paper.json', import.meta.url));
  const data = await res.json();
  return data.questions || [];
}

export async function fetchLiveAnswerKey(config) {
  if (navigator.onLine && !APP_CONFIG.useMockApi) {
    const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/live/answer-key?test_id=${encodeURIComponent(config.test_id)}`);
    if (res.ok) return res.json();
  }
  try {
    const res = await fetch(new URL('../../../data/live_tests/live_sunday_answer_key.json', import.meta.url));
    return res.json();
  } catch {
    return { answers: {} };
  }
}
