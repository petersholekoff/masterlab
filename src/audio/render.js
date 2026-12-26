import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  FFMPEG, run, measureLoudness, analyzeAudio, clamp, round2,
} from './analyze.js';
import { buildPreChain, lufsToLinear, mp3SampleRate } from './params.js';

/**
 * Renders a mastered WAV (24-bit) and MP3 (320 kbps) from the original file.
 * Loudness and true peak are measured and the limiter stage is re-run until the
 * target is reached (within tolerance).
 */
export async function renderMaster({
  original, info, srcAnalysis, params, outWav, outMp3, title = '', onStage = async () => {},
}) {
  const work = await mkdtemp(join(tmpdir(), 'masterlab-'));
  const prePath = join(work, 'pre.wav');
  try {
    const { filter, outSr, outChannels } = buildPreChain(params, srcAnalysis, info);
    await onStage('eq');
    await run(FFMPEG, [
      '-hide_banner', '-nostdin', '-v', 'error', '-y',
      '-i', original, '-vn', '-sn', '-dn', '-map', '0:a:0',
      '-af', filter,
      '-ar', String(outSr), '-ac', String(outChannels),
      '-c:a', 'pcm_f32le', prePath,
    ]);

    const pre = await measureLoudness(prePath);

    let gainDb = params.targetLufs - pre.integratedLufs;
    // Heavy limiting causes inter-sample peaks well above the sample ceiling,
    // so start with a larger safety margin when a lot of gain is added.
    let marginDb = clamp(0.3 + Math.max(0, gainDb - 3) * 0.12, 0.3, 1.5);
    let final = null;
    let attempts = 0;
    const history = [];
    for (let i = 0; i < 6; i++) {
      attempts++;
      await onStage('limit');
      const lim = lufsToLinear(params.ceiling, marginDb);
      const finalChain = `volume=${gainDb.toFixed(2)}dB,alimiter=limit=${lim.toFixed(5)}:attack=5:release=80:level=0:latency=1`;
      await run(FFMPEG, [
        '-hide_banner', '-nostdin', '-v', 'error', '-y',
        '-i', prePath, '-vn', '-sn', '-dn',
        '-af', finalChain,
        '-ar', String(outSr), '-ac', String(outChannels),
        '-map_metadata', '-1',
        '-c:a', 'pcm_s24le', outWav,
      ]);
      final = await measureLoudness(outWav);
      history.push({ gainDb: round2(gainDb), marginDb: round2(marginDb), ...final });
      const errI = params.targetLufs - final.integratedLufs;
      const overTp = final.truePeakDb - params.ceiling;
      const doneI = Math.abs(errI) <= 0.2;
      // If the pre-master peaks stay below the ceiling even after the gain,
      // the limiter is not doing anything and the ceiling is simply not reached.
      const limiterActive = pre.truePeakDb + gainDb > params.ceiling;
      const doneTp = !limiterActive || (overTp <= 0.05 && overTp >= -0.3);
      if (doneI && doneTp) break;
      if (!doneTp) {
        if (overTp > 0.05) marginDb += overTp + 0.08;
        else marginDb = Math.max(0.1, marginDb + (overTp + 0.1) * 0.8);
      }
      if (!doneI) gainDb += errI * (overTp > 0.05 ? 0.9 : 1);
      if (marginDb > 6) marginDb = 6;
    }

    await onStage('mp3');
    await run(FFMPEG, [
      '-hide_banner', '-nostdin', '-v', 'error', '-y',
      '-i', outWav, '-vn', '-sn', '-dn',
      '-ar', String(mp3SampleRate(outSr)), '-ac', String(outChannels),
      '-c:a', 'libmp3lame', '-b:a', '320k',
      '-metadata', `title=${title || ''}`, '-id3v2_version', '3',
      outMp3,
    ]);

    await onStage('measure');
    const analysis = await analyzeAudio(outWav);
    return { final, pre, analysis, attempts, history, outSr, outChannels, mp3SampleRate: mp3SampleRate(outSr) };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

export { clamp };
