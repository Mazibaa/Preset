import { getUserId } from '../../core/user_id.js';
import { dbGet, dbPut } from '../../db/local_db.js';
import { APP_CONFIG } from '../../core/config.js';
import { isOnline } from '../../core/network_monitor.js';

const DEFAULT_PROFILE = { key: 'user_profile', name: 'વિદ્યાર્થી', email: '', phone: '' };

export async function getLocalProfile() {
  const saved = await dbGet('profile', DEFAULT_PROFILE.key);
  if (saved?.updatedAt) return saved;
  await dbPut('profile', DEFAULT_PROFILE);
  return DEFAULT_PROFILE;
}

export async function saveProfile(profileData) {
  const merged = {
    ...DEFAULT_PROFILE,
    ...profileData,
    key: 'user_profile',
    updatedAt: Date.now()
  };
  await dbPut('profile', merged);

  if (isOnline()) {
    try {
      await fetch(`${APP_CONFIG.apiBaseUrl}/api/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...merged, userId: getUserId() })
      });
    } catch (e) {
      console.warn('Cloud profile sync pending');
    }
  }
  return merged;
}
