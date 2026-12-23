export async function handleSyncRoutes(request, env, path) {
  if (path === '/api/sync/manifest' && request.method === 'GET') {
    // GitHub/static manifest fallback; naye chunks yahan configure hote hain
    return new Response(JSON.stringify({
      version: 1,
      chunks: []
    }), { headers: { 'Content-Type': 'application/json' } });
  }
  return new Response(JSON.stringify({ error: 'Invalid sync route' }), { status: 400 });
}
