import { dbGet, dbPut, dbDelete, dbGetAll } from './local_db.js';

export async function saveTestSession(session) {
  return dbPut('sessions', {
    ...session,
    updatedAt: Date.now()
  });
}

export async function getTestSession(id) {
  return dbGet('sessions', id);
}

export async function getAllTestSessions() {
  return dbGetAll('sessions');
}

export async function removeTestSession(id) {
  return dbDelete('sessions', id);
}
