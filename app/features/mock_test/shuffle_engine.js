// Fisher-Yates shuffle + Option ID mapping (A/B/C/D badalne par bhi sahi answer track rahega)

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function shuffleQuestions(questions) {
  return shuffleArray(questions);
}

/**
 * Question ke options ko shuffle karta hai.
 * Har option ka apna stable `id` (opt_1..opt_4) hota hai.
 * Shuffle ke baad A/B/C/D key naye position ke hisaab se assign hoti hai,
 * lekin `correctOptionId` wahi rehta hai.
 */
export function shuffleQuestionOptions(question) {
  const originalOptions = question.options || [];
  if (originalOptions.length === 0) return { ...question };

  const shuffled = shuffleArray(originalOptions).map((opt, idx) => ({
    ...opt,
    displayKey: ['A', 'B', 'C', 'D'][idx] || String(idx + 1)
  }));

  return {
    ...question,
    shuffledOptions: shuffled,
    // Kisi bhi position par correctOptionId match karke nikaal sakte hain
    correctOptionId: question.correctOptionId
  };
}

export function isAnswerCorrect(question, selectedOptionId) {
  if (!selectedOptionId) return false;
  return selectedOptionId === question.correctOptionId;
}
