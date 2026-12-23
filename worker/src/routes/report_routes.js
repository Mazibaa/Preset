export async function handleReportRoutes(request, env, path) {
  if (path === '/api/reports' && request.method === 'POST') {
    const body = await request.json();
    if (!body?.questionId || !Array.isArray(body.reasons)) return new Response('{"error":"Invalid report"}', { status: 400 });
    await env.DB.prepare(
      `INSERT OR IGNORE INTO reports (id, question_id, reasons_json, detail, created_at) VALUES (?, ?, ?, ?, ?)`
    ).bind(
      body.id || `rep_${Date.now()}`,
      body.questionId || '',
      JSON.stringify(body.reasons || []),
      body.detail || '',
      new Date().toISOString()
    ).run();
    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  }
  return new Response(JSON.stringify({ error: 'Invalid report route' }), { status: 400 });
}
