export async function verifyAndAcknowledgeGooglePurchase(env, purchaseToken) {
  try {
    const headers = { Authorization: `Bearer ${await getGoogleAccessToken(env)}` };
    const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${env.GOOGLE_PACKAGE_NAME}/purchases`;
    const token = encodeURIComponent(purchaseToken);
    const res = await fetch(`${base}/subscriptionsv2/tokens/${token}`, { headers });
    if (!res.ok) return { valid: false, error: res.status >= 500 ? 'google_unavailable' : undefined };
    const data = await res.json();
    const item = data.lineItems?.[0];
    const ok = ['ACTIVE', 'IN_GRACE_PERIOD', 'CANCELED'].some((s) => data.subscriptionState === `SUBSCRIPTION_STATE_${s}`);
    if (!ok || !(Date.parse(item?.expiryTime) > Date.now())) return { valid: false };
    if (data.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') {
      const ack = await fetch(`${base}/subscriptions/${item.productId}/tokens/${token}:acknowledge`, { method: 'POST', headers });
      if (!ack.ok) return { valid: false, error: 'acknowledge_failed' };
    }
    return { valid: true, expiresAt: item.expiryTime, acknowledged: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

async function getGoogleAccessToken(env) {
  const sa = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const enc = (obj) => b64(new TextEncoder().encode(JSON.stringify(obj)));
  const now = Math.floor(Date.now() / 1000);
  const input = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(input));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${input}.${b64(sig)}` })
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('Google auth failed');
  return data.access_token;
}
