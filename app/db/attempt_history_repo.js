import { dbGetAll, dbPut } from './local_db.js';

export async function saveAttemptSnapshot(attempt) {
  const record = {
    id: attempt.id || `att_${Date.now()}`,
    createdAt: attempt.createdAt || new Date().toISOString(),
    ...attempt
  };
  await dbPut('attempts', record);
  return record;
}

export async function getAllAttempts() {
  const list = await dbGetAll('attempts');
  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function computeProgressSummary(attempts) {
  if (!attempts || attempts.length === 0) {
    return {
      totalTests: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      totalWrong: 0,
      accuracy: 0,
      subjectStats: [],
      advice: 'હજી સુધી કોઈ મોક ટેસ્ટ આપ્યો નથી. પ્રથમ ટેસ્ટ શરૂ કરો!'
    };
  }

  let totalQuestions = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  const subjectMap = new Map();

  attempts.forEach((att) => {
    totalQuestions += att.totalQuestions || 0;
    totalCorrect += att.correctCount || 0;
    totalWrong += att.wrongCount || 0;

    (att.subjectBreakdown || []).forEach((sb) => {
      const cur = subjectMap.get(sb.subject) || { subject: sb.subject, total: 0, correct: 0, wrong: 0 };
      cur.total += sb.total || 0;
      cur.correct += sb.correct || 0;
      cur.wrong += sb.wrong || 0;
      subjectMap.set(sb.subject, cur);
    });
  });

  const attempted = totalCorrect + totalWrong;
  const accuracy = attempted > 0 ? Math.round((totalCorrect / attempted) * 100) : 0;

  const subjectStats = [...subjectMap.values()].map((s) => ({
    ...s,
    accuracy: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
    wrongPercent: s.total > 0 ? Math.round((s.wrong / s.total) * 100) : 0
  })).sort((a, b) => a.accuracy - b.accuracy);

  let advice = '';
  if (accuracy < 40) {
    advice = 'તમારી તૈયારીનું સ્તર શરૂઆતનું છે. પાયાના વિષયો વાંચો અને દરરોજ 20 પ્રશ્નોની પ્રેક્ટિસ કરો.';
  } else if (accuracy < 60) {
    advice = 'તમે મધ્યમ સ્તરે છો. જે વિષયોમાં ખોટા જવાબો વધુ છે તેના પર ફોકસ કરો.';
  } else if (accuracy < 80) {
    advice = 'સારી પકડ છે! નેગેટિવ માર્કિંગ ધ્યાનમાં રાખીને સ્પીડ અને એક્યુરેસી સુધારો.';
  } else {
    advice = 'ઉત્તમ પ્રદર્શન! માત્ર કન્ફ્યુઝન વાળા પ્રશ્નો અને સમય મેનેજમેન્ટ પર ધ્યાન આપો.';
  }

  return {
    totalTests: attempts.length,
    totalQuestions,
    totalCorrect,
    totalWrong,
    accuracy,
    subjectStats,
    advice
  };
}
