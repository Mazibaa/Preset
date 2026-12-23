import { dbGetAll, dbBulkPut, dbGet, dbPut, dbDelete } from './local_db.js';
import { APP_CONFIG } from '../core/config.js';

let cachedQuestions = null;

export async function ensureSeedQuestions() {
  const existing = await dbGetAll('questions');
  if (existing && existing.some((q) => q.id === 'gk_1')) {
    cachedQuestions = existing;
    return existing;
  }

  await Promise.all(existing.filter((q) => q.id.startsWith('practice_')).map((q) => dbDelete('questions', q.id)));

  // Load from assets/base_db/questions_seed.json
  try {
    const res = await fetch('./assets/base_db/questions_seed.json');
    const data = await res.json();
    if (Array.isArray(data.questions) && data.questions.length > 0) {
      await dbBulkPut('questions', data.questions);
      cachedQuestions = data.questions;
      await dbPut('meta', { key: 'seed_loaded', value: true, version: data.version || 1 });
      return data.questions;
    }
  } catch (err) {
    console.warn('Seed load failed:', err);
  }
  return existing;
}

export async function getAllQuestions() {
  if (cachedQuestions) return cachedQuestions;
  const list = await dbGetAll('questions');
  cachedQuestions = list;
  return list;
}

export function getFilterMetadata(questions) {
  const boards = new Set(['બધા']);
  const years = new Set(['બધા']);
  const exams = new Set(['બધા']);
  const subjects = new Set(['બધા']);
  const topics = new Set(['બધા']);
  const subtopics = new Set(['બધા']);

  questions.forEach((q) => {
    if (q.board) boards.add(q.board);
    if (q.year) years.add(String(q.year));
    if (q.exam) exams.add(q.exam);
    if (q.subject) subjects.add(q.subject);
    if (q.topic) topics.add(q.topic);
    if (q.subtopic) subtopics.add(q.subtopic);
  });

  return {
    board: [...boards],
    year: [...years],
    exam: [...exams],
    subject: [...subjects],
    topic: [...topics],
    subtopic: [...subtopics]
  };
}

export async function queryQuestions(filters = {}) {
  const all = await getAllQuestions();
  const {
    search = '',
    board = '',
    year = '',
    exam = '',
    subject = '',
    topic = '',
    subtopic = '',
    page = 1,
    pageSize = APP_CONFIG.pageSize
  } = filters;

  const term = search.trim().toLowerCase();

  const filtered = all.filter((q) => {
    if (board && board !== 'બધા' && q.board !== board) return false;
    if (year && year !== 'બધા' && String(q.year) !== String(year)) return false;
    if (exam && exam !== 'બધા' && q.exam !== exam) return false;
    if (subject && subject !== 'બધા' && q.subject !== subject) return false;
    if (topic && topic !== 'બધા' && q.topic !== topic) return false;
    if (subtopic && subtopic !== 'બધા' && q.subtopic !== subtopic) return false;

    if (term) {
      const hay = [
        q.questionText,
        q.sourceLabel,
        ...(q.options || []).map((o) => o.text)
      ].join(' ').toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return {
    items,
    total,
    totalPages,
    page: safePage,
    pageSize,
    startIndex: total === 0 ? 0 : start + 1,
    endIndex: Math.min(start + pageSize, total)
  };
}
