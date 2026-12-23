export function analyzeProgress(attempts = []) {
  if (!attempts.length) {
    return {
      totalTests: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      totalWrong: 0,
      overallAccuracy: 0,
      adviceLevel: 'START',
      adviceText: 'હજી સુધી કોઈ ટેસ્ટ આપ્યો નથી. પ્રથમ મોક ટેસ્ટ શરૂ કરો અને તમારી તૈયારી ચકાસો.',
      weakSubjects: [],
      allSubjects: []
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
  const overallAccuracy = attempted > 0 ? Math.round((totalCorrect / attempted) * 100) : 0;

  const allSubjects = [...subjectMap.values()].map((s) => ({
    ...s,
    accuracy: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
    wrongPercent: s.total > 0 ? Math.round((s.wrong / s.total) * 100) : 0
  })).sort((a, b) => a.accuracy - b.accuracy);

  const weakSubjects = allSubjects.filter((s) => s.accuracy < 60 || s.wrongPercent >= 30);

  let adviceLevel = 'GOOD';
  let adviceText = '';

  if (overallAccuracy < 40) {
    adviceLevel = 'LOW';
    adviceText = 'તમારી તૈયારી શરૂઆતના સ્તરે છે. પાયાના વિષયો વાંચો, દરરોજ 20 પ્રશ્નોની પ્રેક્ટિસ કરો અને ઉતાવળા જવાબો ટાળો.';
  } else if (overallAccuracy < 60) {
    adviceLevel = 'MEDIUM';
    adviceText = 'તમે મધ્યમ સ્તરે છો. નીચે દર્શાવેલા નબળા વિષયો પર વધુ ધ્યાન આપો અને ટાઈમ-બાઉન્ડ મોક ટેસ્ટ વધારો.';
  } else if (overallAccuracy < 80) {
    adviceLevel = 'HIGH';
    adviceText = 'સારી પકડ છે! નેગેટિવ માર્કિંગ ધ્યાનમાં રાખીને સ્પીડ અને એક્યુરેસી સંતુલિત કરો.';
  } else {
    adviceLevel = 'EXCELLENT';
    adviceText = 'ઉત્તમ પ્રદર્શન! માત્ર કન્ફ્યુઝન વાળા પ્રશ્નો અને સમય મેનેજમેન્ટ સુધારો.';
  }

  return {
    totalTests: attempts.length,
    totalQuestions,
    totalCorrect,
    totalWrong,
    overallAccuracy,
    adviceLevel,
    adviceText,
    weakSubjects,
    allSubjects
  };
}
