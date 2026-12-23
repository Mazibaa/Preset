import { handleUserRoutes } from './routes/user_routes.js';
import { handleSyncRoutes } from './routes/sync_routes.js';
import { handleSubscriptionRoutes } from './routes/subscription_routes.js';
import { handleLiveRoutes } from './routes/live_routes.js';
import { handleReportRoutes } from './routes/report_routes.js';
import { handleHistoryRoutes } from './routes/history_routes.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      let res;
      if (path === '/api/time') {
        res = new Response(JSON.stringify({ now: Date.now(), iso: new Date().toISOString() }), {
          headers: { 'Content-Type': 'application/json', Date: new Date().toUTCString() }
        });
      } else if (path.startsWith('/api/user')) {
        res = await handleUserRoutes(request, env, path);
      } else if (path.startsWith('/api/sync')) {
        res = await handleSyncRoutes(request, env, path);
      } else if (path.startsWith('/api/subscription')) {
        res = await handleSubscriptionRoutes(request, env, path);
      } else if (path.startsWith('/api/live')) {
        res = await handleLiveRoutes(request, env, path);
      } else if (path.startsWith('/api/reports')) {
        res = await handleReportRoutes(request, env, path);
      } else if (path.startsWith('/api/history')) {
        res = await handleHistoryRoutes(request, env, path);
      } else {
        res = new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
      }

      const headers = new Headers(res.headers);
      Object.entries(CORS_HEADERS).forEach(([k, v]) => headers.set(k, v));
      return new Response(res.body, { status: res.status, headers });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: err instanceof SyntaxError ? 400 : 500,
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
      });
    }
  }
};
