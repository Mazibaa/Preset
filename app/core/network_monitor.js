let pendingCallbacks = [];

export function initNetworkMonitor() {
  const banner = document.getElementById('offline-banner');

  const updateStatus = () => {
    const online = navigator.onLine;
    if (banner) {
      banner.classList.toggle('hidden', online);
    }
    if (online && pendingCallbacks.length > 0) {
      const list = [...pendingCallbacks];
      pendingCallbacks = [];
      list.forEach((cb) => {
        try { cb(); } catch (e) { console.warn(e); }
      });
    }
  };

  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  updateStatus();
}

export function isOnline() {
  return navigator.onLine;
}

export function queueWhenOnline(callback) {
  if (navigator.onLine) {
    callback();
  } else {
    pendingCallbacks.push(callback);
  }
}

// Smart Hybrid check: offline reading allowed, only online-only actions block
export function requireOnline(actionLabel = 'આ સુવિધા') {
  if (navigator.onLine) return true;

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return false;

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="net-popup-overlay">
      <div class="modal-box">
        <div class="modal-header">
          <span class="modal-title">📶 ઇન્ટરનેટ જરૂરી છે</span>
          <button class="modal-close" id="net-popup-close">✕</button>
        </div>
        <p style="margin-bottom: 14px; color: var(--text-secondary);">
          ${actionLabel} માટે ઇન્ટરનેટ ચાલુ કરો (Please turn on your network).
          ઓફલાઈન ડાઉનલોડ કરેલા પ્રશ્નો તમે હાલ પણ જોઈ શકો છો.
        </p>
        <button class="btn-primary btn-full" id="net-popup-ok">બરાબર</button>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('net-popup-close')?.addEventListener('click', close);
  document.getElementById('net-popup-ok')?.addEventListener('click', close);
  return false;
}
