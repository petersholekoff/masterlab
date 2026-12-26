// Calibrates the built-in tonal target curve from a folder of reference masters.
// Usage: node scripts/calibrate-target.mjs /path/with/mastered/files
// Prints the mean normalized 1/3-octave spectrum as a JS array.
import { readdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { analyzeAudio } from '../src/audio/analyze.js';

const dir = process.argv[2];
if (!dir) { console.error('Usage: node scripts/calibrate-target.mjs <dir>'); process.exit(1); }
const files = (await readdir(dir)).filter((f) => /\.(wav|mp3|flac)$/i.test(f) && /master/i.test(f)).sort();
if (!files.length) { console.error('No *master* audio files found'); process.exit(1); }

const results = [];
let next = 0;
async function worker() {
  while (next < files.length) {
    const f = files[next++];
    try {
      const a = await analyzeAudio(join(dir, f));
      results.push(a.bandsNorm);
      console.error('ok', f);
    } catch (e) { console.error('skip', f, e.message); }
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);

const n = results[0].length;
const avg = Array.from({ length: n }, (_, i) => results.reduce((s, r) => s + r[i], 0) / results.length);
// light smoothing (3-point) to avoid narrow spikes
const smooth = avg.map((_, i) => {
  const a = avg[Math.max(0, i - 1)], b = avg[i], c = avg[Math.min(n - 1, i + 1)];
  return Math.round(((a + 2 * b + c) / 4) * 100) / 100;
});
console.log('files:', results.length, 'of', files.length);
console.log(JSON.stringify(smooth));
