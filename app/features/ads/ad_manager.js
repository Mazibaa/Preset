import { evaluateAdPolicy } from './ad_policy_engine.js';
import { APP_CONFIG } from '../../core/config.js';

export async function mountBannerAd(container, screenName) {
  const policy = await evaluateAdPolicy(screenName, 'banner');
  if (!policy.allowed || !window.AndroidAds?.showBanner) return;

  const slot = document.createElement('div');
  slot.className = 'ad-banner-slot';
  slot.style.cssText = `
    margin-top: 12px; padding: 8px; text-align: center;
    background: var(--bg-muted); border: 1px dashed var(--border-color);
    border-radius: 8px; font-size: 0.78rem; color: var(--text-muted);
  `;

  if (window.AndroidAds && typeof window.AndroidAds.showBanner === 'function') {
    slot.textContent = 'Ad';
    window.AndroidAds.showBanner(APP_CONFIG.admobTestIds.banner);
  } else {
    slot.textContent = '📢 જાહેરાત (Banner Test Slot – પ્રીમિયમમાં 0 Ads)';
  }
  container.appendChild(slot);
}

export async function maybeShowInterstitial(screenName) {
  const policy = await evaluateAdPolicy(screenName, 'interstitial');
  if (!policy.allowed) return false;

  if (window.AndroidAds && typeof window.AndroidAds.showInterstitial === 'function') {
    window.AndroidAds.showInterstitial(APP_CONFIG.admobTestIds.interstitial);
    return true;
  }
  console.info('Interstitial ad placeholder (web test)');
  return true;
}

export async function showRewardedAd(onRewardEarned) {
  const policy = await evaluateAdPolicy('rewarded_offer', 'rewarded');
  if (!policy.allowed) return;

  if (window.AndroidAds && typeof window.AndroidAds.showRewarded === 'function') {
    window.AndroidAds.showRewarded(APP_CONFIG.admobTestIds.rewarded, () => {
      onRewardEarned?.();
    });
  } else {
    // Web test me instant reward
    onRewardEarned?.();
  }
}
