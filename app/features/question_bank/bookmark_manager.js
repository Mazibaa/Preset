import { dbGetAll, dbPut, dbDelete, dbGet } from '../../db/local_db.js';

export async function isBookmarked(questionId) {
  const rec = await dbGet('bookmarks', questionId);
  return Boolean(rec);
}

export async function toggleBookmark(questionId) {
  const existing = await dbGet('bookmarks', questionId);
  if (existing) {
    await dbDelete('bookmarks', questionId);
    return false;
  }
  await dbPut('bookmarks', { questionId, savedAt: Date.now() });
  return true;
}

export async function getBookmarkedIds() {
  const list = await dbGetAll('bookmarks');
  return new Set(list.map((b) => b.questionId));
}
