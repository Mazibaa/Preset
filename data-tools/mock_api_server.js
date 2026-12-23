// Local browser/mobile test ke liye lightweight mock API
export const MOCK_API = {
  time: () => ({ now: Date.now() }),
  liveConfig: {
    enabled: true,
    test_id: 'live_sunday_2026_08',
    title: 'રવિવાર લાઈવ ટેસ્ટ',
    start_time_iso: new Date(Date.now() - 10 * 60000).toISOString(),
    end_time_iso: new Date(Date.now() + 110 * 60000).toISOString()
  }
};
