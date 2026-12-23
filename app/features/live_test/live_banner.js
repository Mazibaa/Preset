import { getLiveState } from './live_lock_manager.js';
import { formatCountdown } from '../../core/time_sync.js';
import { navigate } from '../../core/router.js';

export async function renderLiveBanner(container) {
  const { state, config, remainingMs } = await getLiveState();
  if (state === 'DISABLED') return;

  const banner = document.createElement('div');
  banner.className = 'live-banner-card';
  banner.style.cssText = `
    background: linear-gradient(135deg, #1E3A5F, #2563EB);
    color: #fff; padding: 12px 14px; border-radius: 12px;
    margin-bottom: 12px; display: flex; align-items: center;
    justify-content: space-between; gap: 10px; cursor: pointer;
  `;

  if (state === 'UPCOMING') {
    banner.innerHTML = `
      <div>
        <div style="font-size:0.78rem; opacity:0.85;">🔴 આગામી લાઈવ ટેસ્ટ</div>
        <div style="font-weight:700; font-size:0.95rem;">${config.title}</div>
        <div style="font-size:0.82rem;">શરૂ થવામાં બાકી: <strong>${formatCountdown(remainingMs)}</strong></div>
      </div>
      <span style="background:#fff;color:#1E3A5F;padding:6px 10px;border-radius:8px;font-weight:700;font-size:0.82rem;">વિગત</span>
    `;
  } else if (state === 'ACTIVE') {
    banner.innerHTML = `
      <div>
        <div style="font-size:0.78rem; opacity:0.9;">🟢 લાઈવ ટેસ્ટ ચાલુ છે</div>
        <div style="font-weight:700; font-size:0.95rem;">${config.title}</div>
        <div style="font-size:0.82rem;">સમાપ્ત થવામાં: <strong>${formatCountdown(remainingMs)}</strong></div>
      </div>
      <span style="background:#F59E0B;color:#111;padding:6px 10px;border-radius:8px;font-weight:700;font-size:0.82rem;">જોઈન કરો</span>
    `;
  } else {
    banner.innerHTML = `
      <div>
        <div style="font-size:0.78rem; opacity:0.85;">✅ લાઈવ ટેસ્ટ સમાપ્ત</div>
        <div style="font-weight:700; font-size:0.95rem;">${config.title}</div>
        <div style="font-size:0.82rem;">પરિણામ અને જવાબો જુઓ</div>
      </div>
      <span style="background:#fff;color:#1E3A5F;padding:6px 10px;border-radius:8px;font-weight:700;font-size:0.82rem;">પરિણામ</span>
    `;
  }

  banner.addEventListener('click', () => navigate('#/live/lobby'));
  container.prepend(banner);
}
