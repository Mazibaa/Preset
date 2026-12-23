import { getEntitlement } from './entitlement_manager.js';
import { openPaywallModal } from './paywall_screen.js';
import { dbPut } from '../../db/local_db.js';
import { showToast } from '../../core/security.js';

const FREE_LIMITS = {
  mock_test_per_day: 2,
  printable_pdf_per_day: 1
};

/**
 * Central feature gate: Free limits check karta hai, cross hone par Paywall kholta hai.
 */
export async function checkFeatureGate(featureName) {
  const ent = await getEntitlement();

  if (ent.premium) {
    return true;
  }

  if (featureName === 'mock_test') {
    if (ent.dailyMockUsed >= FREE_LIMITS.mock_test_per_day) {
      openPaywallModal('તમારી મર્યાદા પૂરી થઈ ગઈ છે');
      return false;
    }
    ent.dailyMockUsed = (ent.dailyMockUsed || 0) + 1;
    await dbPut('meta', ent);
    return true;
  }

  if (featureName === 'printable_pdf') {
    if (ent.dailyPdfUsed >= FREE_LIMITS.printable_pdf_per_day) {
      openPaywallModal('તમારી મર્યાદા પૂરી થઈ ગઈ છે');
      return false;
    }
    ent.dailyPdfUsed = (ent.dailyPdfUsed || 0) + 1;
    await dbPut('meta', ent);
    return true;
  }

  return true;
}

export async function isPremiumActive() {
  const ent = await getEntitlement();
  return Boolean(ent.premium);
}
