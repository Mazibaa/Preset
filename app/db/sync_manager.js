import { APP_CONFIG } from '../core/config.js';
import { dbBulkPut, dbGet, dbPut } from './local_db.js';
import { requireOnline } from '../core/network_monitor.js';

export async function checkAndSyncUpdates() {
  if (!requireOnline('નવા પ્રશ્નો સિંક કરવા')) return { updated: 0 };

  try {
    const manifestUrl = `${APP_CONFIG.apiBaseUrl}/api/sync/manifest`;
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) return { updated: 0 };

    const manifest = await res.json();
    const localMeta = await dbGet('meta', 'last_sync_version');
    const localVersion = localMeta?.value || 1;

    if (manifest.version <= localVersion) {
      return { updated: 0, version: localVersion };
    }

    let totalAdded = 0;
    for (const chunkUrl of (manifest.chunks || [])) {
      const chunkRes = await fetch(chunkUrl);
      if (chunkRes.ok) {
        const chunkData = await chunkRes.json();
        if (Array.isArray(chunkData.questions) && chunkData.questions.length > 0) {
          await dbBulkPut('questions', chunkData.questions);
          totalAdded += chunkData.questions.length;
        }
      }
    }

    await dbPut('meta', { key: 'last_sync_version', value: manifest.version });
    return { updated: totalAdded, version: manifest.version };
  } catch (err) {
    console.warn('Sync error:', err);
    return { updated: 0, error: true };
  }
}
