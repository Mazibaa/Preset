import { APP_CONFIG } from './config.js';

let serverOffsetMs = 0;
let lastSyncAt = 0;

export async function syncServerTime() {
  if (!navigator.onLine) return false;
  try {
    const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/time`, { cache: 'no-store' });
    if (res.ok) {
      const dateHeader = res.headers.get('date');
      if (dateHeader) {
        const serverTime = new Date(dateHeader).getTime();
        serverOffsetMs = serverTime - Date.now();
        lastSyncAt = Date.now();
        return true;
      }
    }
  } catch (err) {
    console.warn('Time sync failed, using local clock');
  }
  return false;
}

export function getServerNow() {
  return Date.now() + serverOffsetMs;
}

export function getOffsetMs() {
  return serverOffsetMs;
}

export function formatCountdown(msRemaining) {
  if (msRemaining <= 0) return '00:00:00';
  const totalSec = Math.floor(msRemaining / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}
