// PDF/Text paper -> structured JSON MCQ converter template
export function normalizeQuestion(raw) {
  return {
    id: raw.id || `q_${Date.now()}`,
    board: raw.board || 'GPSC',
    year: String(raw.year || ''),
    exam: raw.exam || '',
    subject: raw.subject || '',
    topic: raw.topic || '',
    subtopic: raw.subtopic || '',
    sourceLabel: raw.sourceLabel || `${raw.exam} - ${raw.year}`,
    questionText: raw.questionText,
    options: raw.options,
    correctOptionId: raw.correctOptionId,
    explanation: raw.explanation || ''
  };
}
