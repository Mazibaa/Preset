import { isPremiumActive } from '../subscription/premium_gate.js';

// Ads strictly OFF screens (padhai/test distraction zero)
const STRICT_NO_AD_SCREENS = new Set([
  'mock_test',
  'mock_player',
  'live_test',
  'live_player',
  'printable_setup',
  'report_modal'
]);

// Only these calm screens can show a low-frequency banner
const BANNER_ALLOWED_SCREENS = new Set([
  'pyq_list',
  'profile',
  'progress',
  'result'
]);

let lastInterstitialAt = 0;
const MIN_INTERSTITIAL_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes

export async function evaluateAdPolicy(screenName, adType = 'banner') {
  const premium = await isPremiumActive();
  if (premium) {
    return { allowed: false, reason: 'premium_user' };
  }

  if (STRICT_NO_AD_SCREENS.has(screenName)) {
    return { allowed: false, reason: 'test_or_study_screen' };
  }

  if (adType === 'banner') {
    return {
      allowed: BANNER_ALLOWED_SCREENS.has(screenName),
      reason: 'low_frequency_banner'
    };
  }

  if (adType === 'interstitial') {
    const now = Date.now();
    if (now - lastInterstitialAt < MIN_INTERSTITIAL_INTERVAL_MS) {
      return { allowed: false, reason: 'frequency_cap' };
    }
    if (screenName === 'result') {
      lastInterstitialAt = now;
      return { allowed: true, reason: 'post_test_result' };
    }
    return { allowed: false, reason: 'screen_not_allowed' };
  }

  if (adType === 'rewarded') {
    // User voluntarily watches rewarded ad for extra PDF / extra questions
    return { allowed: true, reason: 'user_initiated_rewarded' };
  }

  return { allowed: false, reason: 'default_off' };
}
