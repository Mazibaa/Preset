export async function handleUserRoutes(request, env, path) {
  if (path === '/api/user/profile' && request.method === 'POST') {
    const body = await request.json();
    const id = body.userId;
    if (!id) return new Response('{"error":"userId required"}', { status: 400 });
    await env.DB.prepare(
      `INSERT INTO users (id, name, email, phone, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, email=excluded.email, phone=excluded.phone, updated_at=excluded.updated_at`
    ).bind(id, body.name || '', body.email || '', body.phone || '', new Date().toISOString()).run();

    return new Response(JSON.stringify({ ok: true, id }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  return new Response(JSON.stringify({ error: 'Invalid user route' }), { status: 400 });
}
