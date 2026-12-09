// Rebuilds public/ binary files (fonts and images) from the text files in assets/.
// Used on hosts where the repo could only be filled with text files. Run before starting the server:
//   node scripts/decode-assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'assets');
let n = 0;
if (fs.existsSync(src)) {
  for (const f of fs.readdirSync(src)) {
    if (!f.endsWith('.b64')) continue;
    const rel = f.slice(0, -4).split('__').join('/');
    const out = path.join(root, 'public', rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(fs.readFileSync(path.join(src, f), 'utf8').trim(), 'base64'));
    n++;
  }
}
console.log(`decoded ${n} assets`);
