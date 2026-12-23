export function generateUnlockToken(testId, endTimeMs) {
  const raw = `${testId}:${endTimeMs}:${Date.now()}`;
  return btoa(raw);
}
