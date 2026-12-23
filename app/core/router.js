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

  const key = routes.has(route) ? route : [...routes.keys()].find((k) => route.startsWith(k + '/'));
  const dynamic = /^#\/(mock\/(player|result)|live\/(lobby|player|result))/.test(route);
  const renderFn = routes.get(key) || (dynamic ? null : routes.get(defaultRoute));
  const page = document.createElement('div');
  view.replaceChildren(page);
  if (typeof onRouteChange === 'function') {
    onRouteChange(route, page);
  }
  if (renderFn) {
    renderFn(page);
  }
}
