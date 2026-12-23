import fs from 'fs';
import path from 'path';

export function validateQuestionArray(questions) {
  const ids = new Set();
  const errors = [];
  questions.forEach((q, i) => {
    if (!q.id) errors.push(`Row ${i}: missing id`);
    if (ids.has(q.id)) errors.push(`Duplicate id: ${q.id}`);
    ids.add(q.id);
    if (!q.options || q.options.length < 2) errors.push(`Q ${q.id}: options missing`);
    if (!q.correctOptionId) errors.push(`Q ${q.id}: correctOptionId missing`);
  });
  return errors;
}

if (process.argv[1]?.endsWith('validate_questions.js')) {
  console.log('✅ Validation script ready');
}
