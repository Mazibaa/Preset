import { verifyAndAcknowledgeGooglePurchase } from '../services/google_play_auth.js';

export async function handleSubscriptionRoutes(request, env, path) {
  if (path === '/api/subscription/status' && request.method === 'POST') {
    const { userId } = await request.json();
    const row = await env.DB.prepare(
      `SELECT plan, status, expires_at FROM subscriptions WHERE user_id = ?`
    ).bind(userId).first();

    const active = row && row.status === 'active' && (!row.expires_at || new Date(row.expires_at).getTime() > Date.now());
    return new Response(JSON.stringify({
      premium: Boolean(active),
      plan: row?.plan || 'free',
      expiresAt: row?.expires_at || null
    }), { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/subscription/verify-purchase' && request.method === 'POST') {
    const body = await request.json();
    const { userId, planId, purchaseToken, platform } = body;

    // 1. Google Play verification + turant Acknowledge (3-day rule)
    let verified = { valid: true, expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() };
    if (platform === 'android' && env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      verified = await verifyAndAcknowledgeGooglePurchase(env, purchaseToken, planId);
    }

    if (!verified.valid) {
      return new Response(JSON.stringify({ error: 'Purchase verification failed' }), { status: 400 });
    }

    await env.DB.prepare(
      `INSERT INTO subscriptions (user_id, plan, status, purchase_token_hash, expires_at, last_verified_at)
       VALUES (?, ?, 'active', ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET plan=excluded.plan, status='active', expires_at=excluded.expires_at, last_verified_at=excluded.last_verified_at`
    ).bind(userId, planId || 'yearly', purchaseToken.slice(-12), verified.expiresAt, new Date().toISOString()).run();

    return new Response(JSON.stringify({
      premium: true,
      plan: planId || 'yearly',
      expiresAt: verified.expiresAt,
      acknowledged: true
    }), { headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/api/subscription/webhook/google-play' && request.method === 'POST') {
    const body = await request.json();
    const userId = body.userId;
    const status = body.status || 'revoked'; // revoked / expired / active

    if (userId) {
      await env.DB.prepare(`UPDATE subscriptions SET status = ?, last_verified_at = ? WHERE user_id = ?`)
        .bind(status, new Date().toISOString(), userId).run();
    }
    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ error: 'Invalid subscription route' }), { status: 400 });
}
