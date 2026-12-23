import { dbGet, dbPut } from '../../db/local_db.js';
import { APP_CONFIG } from '../../core/config.js';
import { isOnline } from '../../core/network_monitor.js';
import { getLocalProfile } from '../auth/auth_service.js';

const ENTITLEMENT_KEY = 'user_entitlement';

const DEFAULT_ENTITLEMENT = {
  key: ENTITLEMENT_KEY,
  premium: false,
  plan: 'free',
  expiresAt: null,
  dailyMockUsed: 0,
  dailyPdfUsed: 0,
  lastUsageDate: new Date().toISOString().slice(0, 10)
};

export async function getEntitlement() {
  let ent = await dbGet('meta', ENTITLEMENT_KEY);
  if (!ent) {
    ent = { ...DEFAULT_ENTITLEMENT };
    await dbPut('meta', ent);
  }

  // Reset daily counters if date changed
  const today = new Date().toISOString().slice(0, 10);
  if (ent.lastUsageDate !== today) {
    ent.dailyMockUsed = 0;
    ent.dailyPdfUsed = 0;
    ent.lastUsageDate = today;
    await dbPut('meta', ent);
  }

  // Check expiry
  if (ent.premium && ent.expiresAt && new Date(ent.expiresAt).getTime() < Date.now()) {
    ent.premium = false;
    ent.plan = 'free';
    await dbPut('meta', ent);
  }

  return ent;
}

export async function refreshEntitlementFromServer() {
  if (!isOnline() || APP_CONFIG.useMockApi) return getEntitlement();

  try {
    const profile = await getLocalProfile();
    const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/subscription/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: profile.email || profile.phone || 'local_user' })
    });
    if (res.ok) {
      const serverData = await res.json();
      const current = await getEntitlement();
      const updated = {
        ...current,
        premium: Boolean(serverData.premium),
        plan: serverData.plan || (serverData.premium ? 'premium' : 'free'),
        expiresAt: serverData.expiresAt || null,
        lastVerifiedAt: Date.now()
      };
      await dbPut('meta', updated);
      return updated;
    }
  } catch (e) {
    console.warn('Entitlement refresh failed, using local cache');
  }
  return getEntitlement();
}

export async function setPremiumEntitlement({ plan = 'yearly', expiresAt }) {
  const ent = await getEntitlement();
  const updated = {
    ...ent,
    premium: true,
    plan,
    expiresAt: expiresAt || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
  };
  await dbPut('meta', updated);
  return updated;
}
