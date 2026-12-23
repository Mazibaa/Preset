import { getLiveConfigFromDB, saveLiveConfig } from '../services/live_config_service.js';
import { generateUnlockToken } from '../services/crypto_service.js';

export async function handleLiveRoutes(request, env, path) {
  const url = new URL(request.url);

  if (path === '/api/live/config' && request.method === 'GET') {
    const cfg = await getLiveConfigFromDB(env);
    const { paper_json, answer_key_json, ...pub } = cfg;
    return new Response(JSON.stringify({ ...pub, show_leaderboard: env.SHOW_LEADERBOARD === 'true' }), { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/live/admin/toggle' && request.method === 'POST') {
    if (!env.ADMIN_TOKEN || request.headers.get('Authorization') !== `Bearer ${env.ADMIN_TOKEN}`) return new Response('{"error":"Unauthorized"}', { status: 401 });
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
    const paper = JSON.parse(cfg.paper_json || '[]');
    const questions = (paper.questions || paper).map(({ correctOptionId, explanation, ...q }) => q);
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
    return new Response(JSON.stringify({ answers: ((k) => k.answers || k)(JSON.parse(cfg.answer_key_json || '{}')) }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (path === '/api/live/submit' && request.method === 'POST') {
    const { test_id, user_id, answers = {} } = await request.json();
    const cfg = await getLiveConfigFromDB(env);
    const now = Date.now();
    if (!user_id || !cfg.enabled || cfg.test_id !== test_id || now < Date.parse(cfg.start_time_iso) || now > Date.parse(cfg.end_time_iso) + 60000) {
      return new Response('{"error":"Submission closed"}', { status: 403 });
    }
    const raw = JSON.parse(cfg.answer_key_json || '{}');
    const key = raw.answers || raw;
    let c = 0, w = 0;
    for (const [q, o] of Object.entries(answers)) if (key[q]) key[q] === o ? c++ : w++;
    await env.DB.prepare(`INSERT OR IGNORE INTO live_attempts (id, test_id, user_id, score, correct_count, wrong_count, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(`${test_id}_${user_id}`, test_id, user_id, c - w * 0.25, c, w, new Date().toISOString()).run();
    return new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/live/rank' && request.method === 'GET') {
    const cfg = await getLiveConfigFromDB(env);
    if (Date.now() < Date.parse(cfg.end_time_iso)) return new Response('{"error":"Not yet"}', { status: 403 });
    const { results } = await env.DB.prepare(`SELECT score FROM live_attempts WHERE test_id = ? ORDER BY score DESC LIMIT 50`)
      .bind(url.searchParams.get('test_id')).all();
    return new Response(JSON.stringify({ ranks: results || [] }), { headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ error: 'Invalid live route' }), { status: 400 });
}
