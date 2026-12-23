import { dbGet, dbPut } from '../../db/local_db.js';
import { APP_CONFIG } from '../../core/config.js';
import { isOnline } from '../../core/network_monitor.js';

const DEFAULT_PROFILE = {
  key: 'user_profile',
  name: 'tina godhani',
  email: 'tinagodhani17@gmail.com',
  phone: '9106081202'
};

export async function getLocalProfile() {
  const saved = await dbGet('profile', DEFAULT_PROFILE.key);
  if (saved) return saved;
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
        body: JSON.stringify(merged)
      });
    } catch (e) {
      console.warn('Cloud profile sync pending');
    }
  }
  return merged;
}
