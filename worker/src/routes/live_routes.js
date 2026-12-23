import { getLiveConfigFromDB, saveLiveConfig } from '../services/live_config_service.js';
import { generateUnlockToken } from '../services/crypto_service.js';

export async function handleLiveRoutes(request, env, path) {
  const url = new URL(request.url);

  if (path === '/api/live/config' && request.method === 'GET') {
    const cfg = await getLiveConfigFromDB(env);
    return new Response(JSON.stringify(cfg), { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/live/admin/toggle' && request.method === 'POST') {
    const body = await request.json();
    await saveLiveConfig(env, body);
    return new Response(JSON.stringify({ ok: true, config: body }), { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/live/unlock-key' && request.method === 'POST') {
    const { test_id } = await request.json();
    const cfg = await getLiveConfigFromDB(env);
    const now = Date.now();
    const start = new Date(cfg.start_time_iso).getTime();
    const end = new Date(cfg.end_time_iso).getTime();

    if (!cfg.enabled || now < start || now >= end) {
      return new Response(JSON.stringify({ error: 'લાઈવ ટેસ્ટ હાલ સક્રિય નથી' }), { status: 403 });
    }

    const token = generateUnlockToken(test_id, end);
    const questions = cfg.paper_json ? JSON.parse(cfg.paper_json) : [];
    return new Response(JSON.stringify({ unlockToken: token, questions }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (path === '/api/live/answer-key' && request.method === 'GET') {
    const testId = url.searchParams.get('test_id');
    const cfg = await getLiveConfigFromDB(env);
    const now = Date.now();
    const end = new Date(cfg.end_time_iso).getTime();

    if (now < end && cfg.test_id === testId) {
      return new Response(JSON.stringify({ error: 'ઉત્તર કી 10:00 AM પછી અનલોક થશે' }), { status: 403 });
    }
    return new Response(JSON.stringify({ answers: cfg.answer_key_json ? JSON.parse(cfg.answer_key_json) : {} }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (path === '/api/live/submit' && request.method === 'POST') {
    const body = await request.json();
    await env.DB.prepare(
      `INSERT INTO live_attempts (id, test_id, user_id, score, correct_count, wrong_count, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      `la_${Date.now()}`, body.test_id, body.user_id,
      body.score || 0, body.correct_count || 0, body.wrong_count || 0,
      new Date().toISOString()
    ).run();
    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/live/rank' && request.method === 'GET') {
    const testId = url.searchParams.get('test_id');
    const { results } = await env.DB.prepare(
      `SELECT user_id, score FROM live_attempts WHERE test_id = ? ORDER BY score DESC LIMIT 50`
    ).bind(testId).all();
    return new Response(JSON.stringify({ ranks: results || [] }), { headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ error: 'Invalid live route' }), { status: 400 });
}
