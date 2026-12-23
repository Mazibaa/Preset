const routes = new Map();
let defaultRoute = '#/pyq';
let onRouteChange = null;

export function registerRoute(path, renderFn) {
  routes.set(path, renderFn);
}

export function setDefaultRoute(path) {
  defaultRoute = path;
}

export function navigate(path) {
  if (window.location.hash === path) {
    renderCurrentRoute();
  } else {
    window.location.hash = path;
  }
}

export function initRouter(callback) {
  onRouteChange = callback;
  window.addEventListener('hashchange', renderCurrentRoute);
  if (!window.location.hash) {
    window.location.hash = defaultRoute;
  } else {
    renderCurrentRoute();
  }
}

export function getCurrentRoute() {
  return window.location.hash || defaultRoute;
}

export function renderCurrentRoute() {
  const route = getCurrentRoute();
  const view = document.getElementById('app-view');
  if (!view) return;

  const renderFn = routes.get(route) || routes.get(defaultRoute);
  if (typeof onRouteChange === 'function') {
    onRouteChange(route);
  }
  if (renderFn) {
    view.innerHTML = '';
    renderFn(view);
  }
}
