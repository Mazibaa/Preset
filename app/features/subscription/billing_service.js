import { APP_CONFIG } from '../../core/config.js';
import { getUserId } from '../../core/user_id.js';
import { setPremiumEntitlement } from './entitlement_manager.js';
import { requireOnline } from '../../core/network_monitor.js';

async function verify(token, planId) {
  try {
    const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/subscription/verify-purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: getUserId(), planId, purchaseToken: token, platform: 'android' })
    });
    if (!res.ok) return { success: false, reason: 'verification_failed' };
    const data = await res.json();
    await setPremiumEntitlement({ plan: data.plan, expiresAt: data.expiresAt });
    window.AndroidBilling?.acknowledge(token);
    return { success: true, ...data };
  } catch {
    return { success: false, reason: 'network_error' };
  }
}

export async function purchasePremiumPlan(planId = 'premium_yearly_250') {
  if (!requireOnline('પ્રીમિયમ સબસ્ક્રિપ્શન')) return { success: false, reason: 'offline' };
  if (!window.AndroidBilling) {
    if (!APP_CONFIG.useMockApi) return { success: false, reason: 'ખરીદી Android એપમાં જ ઉપલબ્ધ છે' };
    await setPremiumEntitlement({ plan: 'yearly' });
    return { success: true, verifiedBy: 'web_mock' };
  }
  return new Promise((resolve) => {
    const done = (e) => {
      window.removeEventListener('billing:result', done);
      const { token, error } = e.detail;
      resolve(token ? verify(token, planId) : { success: false, reason: error });
    };
    window.addEventListener('billing:result', done);
    window.AndroidBilling.launchPurchase(planId);
  });
}

window.addEventListener('billing:restore', (e) => verify(e.detail.token, e.detail.productId));
window.AndroidBilling?.restore();
