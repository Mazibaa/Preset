export async function handleHistoryRoutes(request, env, path) {
  if (path === '/api/history/summary' && request.method === 'POST') {
    const body = await request.json();
    if (!body.userId) return new Response('{"error":"userId required"}', { status: 400 });
    await env.DB.prepare(
      `INSERT INTO history_summary (id, user_id, attempt_title, score, accuracy, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(
      `hs_${Date.now()}`, body.userId || 'local', body.title || 'મોકટેસ્ટ',
      body.score || 0, body.accuracy || 0, new Date().toISOString()
    ).run();
    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  }
  return new Response(JSON.stringify({ error: 'Invalid history route' }), { status: 400 });
}
