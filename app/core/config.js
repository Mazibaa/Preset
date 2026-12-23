export const APP_CONFIG = {
  appName: 'PYQ Exam App',
  version: '1.0.0',
  // Deployment ke baad yahan Cloudflare Worker URL dalna:
  apiBaseUrl: 'https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev',
  // Local test / offline mode flag
  useMockApi: false,
  themeStorageKey: 'pyq_theme_preference',
  profileStorageKey: 'pyq_user_profile',
  admobTestIds: {
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917'
  },
  pageSize: 50,
  reportOptions: [
    'જવાબ ખોટો છે.',
    'એકપણ જવાબ સાચો નથી.',
    'એકથી વધુ સાચા જવાબ',
    'પ્રશ્નમાં જ ભૂલ છે.',
    'સોલ્યુશન ખોટું છે.',
    'ટાઈપિંગ ભૂલ',
    'સમજી ના શકાય તેવા નિશાન છે.',
    'માહિતી અપૂર્ણ છે.',
    'Image નથી.',
    'ઉપરના સિવાયની સમસ્યા'
  ]
};
