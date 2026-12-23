import fs from 'fs';
import path from 'path';

const dataDir = path.resolve('data/pyq');
const outPath = path.resolve('app/assets/base_db/questions_seed.json');

let allQuestions = [];
if (fs.existsSync(dataDir)) {
  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.json'));
  for (const file of files) {
    const parsed = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
    if (Array.isArray(parsed.questions)) allQuestions.push(...parsed.questions);
    else if (Array.isArray(parsed)) allQuestions.push(...parsed);
  }
}

if (allQuestions.length > 0) {
  fs.writeFileSync(outPath, JSON.stringify({ version: Date.now(), questions: allQuestions }, null, 2));
  console.log(`✅ Base pack built: ${allQuestions.length} questions`);
}
