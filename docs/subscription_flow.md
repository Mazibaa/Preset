# Subscription Flow (₹250/year)
1. Free user hits daily limit (`mock_test`: 2/day, `printable_pdf`: 1/day).
2. Paywall modal opens (`તમારી મર્યાદા પૂરી થઈ ગઈ છે`).
3. User clicks Buy -> Google Play Billing (APK) / Web Mock (browser test).
4. Worker verifies purchaseToken via Google Play API and sends Acknowledge within 3 days.
5. D1 `subscriptions` row updated `active` with `expires_at`.
6. RTDN webhook + app-open status check ensures refund/revoke turns premium OFF immediately.
