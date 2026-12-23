import { shuffleQuestions } from './shuffle_engine.js';

/**
 * Har selected topic/subtopic ke liye kitne questions available hain wo check karta hai.
 */
export function validateTopicAvailability(allQuestions, selections, totalRequested) {
  const details = [];
  let totalAvailable = 0;

  for (const sel of selections) {
    const matching = allQuestions.filter((q) => {
      if (sel.subject && sel.subject !== 'બધા' && q.subject !== sel.subject) return false;
      if (sel.topic && sel.topic !== 'બધા' && q.topic !== sel.topic) return false;
      if (sel.subtopic && sel.subtopic !== 'બધા' && q.subtopic !== sel.subtopic) return false;
      return true;
    });

    const available = matching.length;
    totalAvailable += available;
    details.push({
      ...sel,
      requested: sel.count || 0,
      available,
      ok: available >= (sel.count || 0)
    });
  }

  return {
    details,
    totalAvailable,
    totalRequested,
    enough: totalAvailable >= totalRequested
  };
}

/**
 * Selected filters ke hisaab se random questions uthata hai.
 * Agar selections khali hain to poore bank se random uthata hai.
 */
export function generateMockPaper(allQuestions, selections = [], totalQuestions = 20) {
  let pool = [];

  if (!selections || selections.length === 0) {
    pool = [...allQuestions];
  } else {
    for (const sel of selections) {
      const matching = allQuestions.filter((q) => {
        if (sel.subject && sel.subject !== 'બધા' && q.subject !== sel.subject) return false;
        if (sel.topic && sel.topic !== 'બધા' && q.topic !== sel.topic) return false;
        if (sel.subtopic && sel.subtopic !== 'બધા' && q.subtopic !== sel.subtopic) return false;
        return true;
      });
      const count = sel.count || matching.length;
      pool.push(...shuffleQuestions(matching).slice(0, count));
    }
  }

  // Duplicate question IDs remove karo
  const seen = new Set();
  const uniquePool = pool.filter((q) => {
    if (seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });

  const finalQuestions = shuffleQuestions(uniquePool).slice(0, totalQuestions);
  return {
    questions: finalQuestions,
    requested: totalQuestions,
    generated: finalQuestions.length,
    shortage: finalQuestions.length < totalQuestions
  };
}
