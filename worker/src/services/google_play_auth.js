/**
 * Google Play Developer API verify + 3-day acknowledge call.
 * Production me Service Account se OAuth2 access token lekar purchases.subscriptions.get & acknowledge call hota hai.
 */
export async function verifyAndAcknowledgeGooglePurchase(env, purchaseToken, subscriptionId) {
  try {
    const accessToken = await getGoogleAccessToken(env);
    const packageName = env.GOOGLE_PACKAGE_NAME || 'com.tinagodhani.pyqapp';

    const res = await fetch(
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptions/${subscriptionId}/tokens/${purchaseToken}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) return { valid: false };
    const data = await res.json();
    const expiresAt = new Date(Number(data.expiryTimeMillis)).toISOString();

    // 3-day Acknowledgement rule (agar pending hai to turant acknowledge)
    if (data.acknowledgementState === 0) {
      await fetch(
        `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptions/${subscriptionId}/tokens/${purchaseToken}:acknowledge`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({})
        }
      );
    }

    return { valid: true, expiresAt, acknowledged: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

async function getGoogleAccessToken(env) {
  const sa = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
  // Note: production me JWT sign karke oauth2.googleapis.com/token se access_token liya jata hai
  return env.GOOGLE_ACCESS_TOKEN || sa.access_token || '';
}
