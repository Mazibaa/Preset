let longPressTimer = null;

export function initSecurity() {
  // 1. Native Android FLAG_SECURE trigger if running in APK wrapper
  if (window.AndroidSecurity && typeof window.AndroidSecurity.enableFlagSecure === 'function') {
    try {
      window.AndroidSecurity.enableFlagSecure();
    } catch (e) {
      console.warn('Native FLAG_SECURE error:', e);
    }
  }

  // 2. Disable right click / context menu
  document.addEventListener('contextmenu', (e) => {
    // Allow inside input/textarea for editing
    const tag = e.target?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
    }
  });

  // 3. Disable text selection & copy outside inputs
  ['selectstart', 'copy', 'cut', 'dragstart'].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      const tag = e.target?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
      }
    });
  });

  // 4. Disable long-press selection on touch devices
  document.addEventListener('touchstart', (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    longPressTimer = setTimeout(() => {
      e.preventDefault();
    }, 500);
  }, { passive: true });

  document.addEventListener('touchend', () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  }, { passive: true });

  // 5. Block screenshot shortcuts on desktop/webview
  document.addEventListener('keyup', (e) => {
    if (e.key === 'PrintScreen') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('Screenshot disabled');
      }
      showToast('સ્ક્રીનશોટ લેવાની મનાઈ છે.');
    }
  });
}

export function showToast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2600);
}
