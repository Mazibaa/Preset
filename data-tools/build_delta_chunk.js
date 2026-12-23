import fs from 'fs';
import path from 'path';

const dataDir = path.resolve('data/pyq');
const outDir = path.resolve('app/assets/base_db/chunks');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

console.log('✅ Delta chunk builder ready for daily updates');
