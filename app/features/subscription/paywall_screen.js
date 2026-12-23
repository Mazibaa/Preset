import { purchasePremiumPlan } from './billing_service.js';
import { showToast } from '../../core/security.js';
import { getEntitlement } from './entitlement_manager.js';

export function openPaywallModal(title = 'તમારી મર્યાદા પૂરી થઈ ગઈ છે') {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="paywall-overlay">
      <div class="modal-box" style="text-align:center;">
        <div style="width:54px; height:54px; margin:0 auto 10px; border-radius:50%; background:var(--primary-soft); display:flex; align-items:center; justify-content:center; font-size:1.6rem;">
          ⏳
        </div>
        <h2 style="font-size:1.15rem; font-weight:700; margin-bottom:8px;">${title}</h2>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:16px;">
          મર્યાદા વધારવા માટે અમારી પ્રીમિયમ સભ્યતા ખરીદો.
        </p>

        <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:14px; text-align:left;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong>પ્રીમિયમ પ્લાન</strong>
            <span style="font-size:1.1rem; font-weight:800; color:var(--primary);">₹250 / વર્ષ</span>
          </div>
          <ul style="font-size:0.85rem; color:var(--text-secondary); margin-left:18px; line-height:1.8;">
            <li>અમર્યાદિત મોક ટેસ્ટ અને PDF ડાઉનલોડ</li>
            <li>સંપૂર્ણ જાહેરાત મુક્ત (0 Ads)</li>
            <li>લાઈવ ટેસ્ટ અને પ્રોગ્રેસ કાર્ડ સુવિધા</li>
          </ul>
        </div>

        <button class="btn-primary btn-full" id="buy-premium-btn" style="margin-bottom:10px;">
          ✨ વિગતવાર માહિતી / ખરીદો
        </button>
        <button id="paywall-later-btn" style="background:transparent; border:none; color:var(--text-muted); font-size:0.88rem; cursor:pointer;">
          Maybe later
        </button>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('paywall-later-btn')?.addEventListener('click', close);

  document.getElementById('buy-premium-btn')?.addEventListener('click', async () => {
    const res = await purchasePremiumPlan('premium_yearly_250');
    if (res.success) {
      close();
      showToast('🎉 પ્રીમિયમ સક્રિય થયું! હવે તમામ સુવિધાઓ અનલોક છે.');
    } else {
      showToast(`પેમેન્ટ પૂર્ણ થયું નથી (${res.reason || ''})`);
    }
  });
}

export async function renderPaywallScreen(container) {
  const ent = await getEntitlement();
  container.innerHTML = `
    <section class="profile-card" style="text-align:center;">
      <h2 style="font-size:1.15rem; margin-bottom:8px;">પ્રીમિયમ સભ્યતા</h2>
      <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:12px;">
        સ્થિતિ: <strong>${ent.premium ? 'પ્રીમિયમ સક્રિય ✅' : 'ફ્રી વર્ઝન'}</strong>
      </p>
      <button class="btn-primary btn-full" id="open-paywall-btn">
        પ્લાન જુઓ (₹250 / વર્ષ)
      </button>
    </section>
  `;
  container.querySelector('#open-paywall-btn')?.addEventListener('click', () => openPaywallModal('પ્રીમિયમ સભ્યતા ખરીદો'));
}
