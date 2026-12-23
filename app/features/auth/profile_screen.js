import { getLocalProfile, saveProfile } from './auth_service.js';
import { applyTheme, getSavedTheme } from '../../main.js';
import { showToast } from '../../core/security.js';
import { checkAndSyncUpdates } from '../../db/sync_manager.js';
import { requireOnline } from '../../core/network_monitor.js';

export async function renderProfileScreen(container) {
  const profile = await getLocalProfile();
  const currentTheme = getSavedTheme();

  container.innerHTML = `
    <section class="profile-card">
      <div class="profile-top">
        <div class="profile-avatar">👤</div>
        <div>
          <div style="font-size: 0.8rem; color: var(--text-muted);">હેલો</div>
          <div id="profile-display-name" style="font-size: 1.15rem; font-weight: 700;">
            ${profile.name || 'User'}
          </div>
        </div>
      </div>

      <div class="profile-field">
        <span id="profile-name-val">${profile.name || ''}</span>
        <button class="edit-icon-btn" id="edit-name-btn" data-edit="name" title="નામ બદલો">✏️</button>
      </div>

      <div class="profile-field">
        <span>${profile.email || 'ઈમેલ ઉમેરો'}</span>
        <button class="edit-icon-btn" data-edit="email">✏️</button>
      </div>

      <div class="profile-field">
        <span>${profile.phone || 'મોબાઈલ નંબર ઉમેરો'}</span>
        <button class="edit-icon-btn" data-edit="phone">✏️</button>
      </div>
    </section>

    <section class="profile-card">
      <h3 style="font-size: 1rem; margin-bottom: 6px;">🎨 થીમ પસંદ કરો (Theme)</h3>
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 10px;">
        લાંબા સમય સુધી વાંચવા માટે આંખોને અનુકૂળ થીમ પસંદ કરો.
      </p>
      <div class="theme-options">
        <button class="theme-choice ${currentTheme === 'light' ? 'active' : ''}" data-theme-choice="light">
          📄 Paper Light
        </button>
        <button class="theme-choice ${currentTheme === 'dark' ? 'active' : ''}" data-theme-choice="dark">
          🌙 Dark
        </button>
        <button class="theme-choice ${currentTheme === 'system' ? 'active' : ''}" data-theme-choice="system">
          ⚙️ System
        </button>
      </div>
    </section>

    <section class="profile-card">
      <a href="#/subscription" class="btn-primary btn-full" style="display:block;text-align:center;margin-bottom:12px;">✨ પ્રીમિયમ સભ્યતા</a>
      <h3 style="font-size: 1rem; margin-bottom: 10px;">🔄 ડેટા અપડેટ</h3>
      <button class="btn-primary btn-full" id="sync-now-btn">
        નવા પ્રશ્નો ચેક કરો (Sync)
      </button>
    </section>
  `;

  container.querySelectorAll('[data-edit]').forEach((editBtn) => editBtn.addEventListener('click', () => {
    const key = editBtn.dataset.edit;
    const label = { name: 'નામ', email: 'ઈમેલ', phone: 'મોબાઈલ નંબર' }[key];
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `<div class="modal-overlay"><div class="modal-box">
      <div class="modal-header"><span class="modal-title">${label} બદલો</span><button class="modal-close" id="close-field-modal">✕</button></div>
      <input id="field-edit-input" class="search-input" style="width:100%;margin-bottom:12px;" />
      <button class="btn-primary btn-full" id="save-field-btn">સાચવો</button></div></div>`;
    const input = document.getElementById('field-edit-input');
    input.value = profile[key] || '';
    document.getElementById('close-field-modal').addEventListener('click', () => { modalRoot.innerHTML = ''; });
    document.getElementById('save-field-btn').addEventListener('click', async () => {
      const value = input.value.trim();
      if (key === 'name' && !value) return showToast('નામ ખાલી ન રાખો');
      await saveProfile({ ...profile, [key]: value });
      modalRoot.innerHTML = '';
      renderProfileScreen(container);
    });
  }));

  // Theme choices
  container.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-theme-choice');
      applyTheme(choice);
      renderProfileScreen(container);
    });
  });

  // Manual Sync
  container.querySelector('#sync-now-btn')?.addEventListener('click', async () => {
    if (!requireOnline('ડેટા સિંક')) return;
    const res = await checkAndSyncUpdates();
    if (res.updated > 0) {
      showToast(`${res.updated} નવા પ્રશ્નો ઉમેરાયા!`);
    } else {
      showToast('તમારા ડેટા અપ-ટુ-ડેટ છે');
    }
  });
}
