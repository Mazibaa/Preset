import { dbPut, dbGetAll, dbDelete } from '../../db/local_db.js';
import { APP_CONFIG } from '../../core/config.js';
import { isOnline } from '../../core/network_monitor.js';

export async function submitErrorReport(payload) {
  const record = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    questionId: payload.questionId,
    reasons: payload.reasons,
    detail: payload.detail || '',
    createdAt: new Date().toISOString(),
    synced: false
  };

  await dbPut('reports_queue', record);

  if (isOnline()) {
    await flushReportQueue();
  }
  return record;
}

export async function flushReportQueue() {
  if (!isOnline()) return 0;
  const queue = await dbGetAll('reports_queue');
  const unsynced = queue.filter((r) => !r.synced);
  let sent = 0;

  for (const item of unsynced) {
    try {
      const res = await fetch(`${APP_CONFIG.apiBaseUrl}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
      if (res.ok) {
        await dbDelete('reports_queue', item.id);
        sent++;
      }
    } catch (e) {
      break;
    }
  }
  return sent;
}

window.addEventListener('online', flushReportQueue);
flushReportQueue();
