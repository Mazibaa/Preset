export async function checkFreeLimit(env, userId) {
  const row = await env.DB.prepare(`SELECT plan, status FROM subscriptions WHERE user_id = ?`).bind(userId).first();
  const premium = row && row.status === 'active' && row.plan !== 'free';
  return { premium: Boolean(premium), dailyMockLimit: premium ? 999 : 2 };
}
