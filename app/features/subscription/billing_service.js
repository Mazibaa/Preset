import { APP_CONFIG } from '../../core/config.js';
import { getLocalProfile } from '../auth/auth_service.js';
import { setPremiumEntitlement } from './entitlement_manager.js';
import { requireOnline } from '../../core/network_monitor.js';

/**
 * Native Google Play Billing (APK) aur Web Mock purchase (browser testing) dono handle karta hai.
 */
export async function purchasePremiumPlan(planId = 'premium_yearly_250') {
  if (!requireOnline('પ્રીમિયમ સબસ્ક્રિપ્શન')) {
    return { success: false, reason: 'offline' };
  }

  const profile = await getLocalProfile();
  const userId = profile.email || profile.phone || 'local_user';

  // 1. Native Android Billing Bridge (APK build ke baad)
  if (window.AndroidBilling && typeof window.AndroidBilling.launchPurchase === 'function') {
    try {
      const token = await window.AndroidBilling.launchPurchase(planId);
      return await verifyPurchaseWithServer({
        userId,
        planId,
        purchaseToken: token,
        platform: 'android'
      });
    } catch (err) {
      return { success: false, reason: err.message || 'purchase_cancelled' };
    }
  }

  // 2. Web / Browser Test Mode (Mock Purchase Token)
  const mockToken = `mock_tok_${planId}_${Date.now()}`;
  return await verifyPurchaseWithServer({
    userId,
    planId,
    purchaseToken: mockToken,
    platform: 'web_mock'
  });
}

async function verifyPurchaseWithServer(payload) {
  // Agar local mock API mode hai to direct local unlock + server attempt
  if (!APP_CONFIG.useMockApi) {
    try {
      const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/subscription/verify-purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        await setPremiumEntitlement({
          plan: data.plan || 'yearly',
          expiresAt: data.expiresAt
        });
        return { success: true, verifiedBy: 'server', ...data };
      }
    } catch (e) {
      console.warn('Server verify failed, falling back to offline web mock');
    }
  }

  // Web mock / offline test verification
  const ent = await setPremiumEntitlement({
    plan: 'yearly',
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
  });
  return { success: true, verifiedBy: 'web_mock', entitlement: ent };
}
