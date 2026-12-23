export async function getLiveConfigFromDB(env) {
  const row = await env.DB.prepare(`SELECT * FROM live_configs ORDER BY updated_at DESC LIMIT 1`).first();
  if (!row) {
    return { enabled: false, test_id: 'none', title: '', start_time_iso: '', end_time_iso: '' };
  }
  return {
    enabled: Boolean(row.enabled),
    test_id: row.test_id,
    title: row.title,
    start_time_iso: row.start_time_iso,
    end_time_iso: row.end_time_iso,
    duration_minutes: row.duration_minutes || 120,
    paper_json: row.paper_json,
    answer_key_json: row.answer_key_json
  };
}

export async function saveLiveConfig(env, cfg) {
  await env.DB.prepare(
    `INSERT INTO live_configs (test_id, enabled, title, start_time_iso, end_time_iso, duration_minutes, paper_json, answer_key_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(test_id) DO UPDATE SET enabled=excluded.enabled, title=excluded.title, start_time_iso=excluded.start_time_iso, end_time_iso=excluded.end_time_iso, paper_json=excluded.paper_json, answer_key_json=excluded.answer_key_json, updated_at=excluded.updated_at`
  ).bind(
    cfg.test_id || 'live_test',
    cfg.enabled ? 1 : 0,
    cfg.title || '',
    cfg.start_time_iso || '',
    cfg.end_time_iso || '',
    cfg.duration_minutes || 120,
    JSON.stringify(cfg.paper_json || []),
    JSON.stringify(cfg.answer_key_json || {}),
    new Date().toISOString()
  ).run();
}
