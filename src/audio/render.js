import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import {
  FFMPEG, run, measureLoudness, analyzeAudio, clamp, round2,
} from './analyze.js';
import { buildPreChain, lufsToLinear, mp3SampleRate, mp3Bitrate } from './params.js';

// Native output: the mastered track is delivered in the same format as the uploaded
// song — including bit depth for PCM formats (WAV 16-bit stays WAV 16-bit, FLAC 16
// stays FLAC 16, WAV 24/FLAC 24 stays 24, 32-bit float stays 32-bit float).
const NATIVE_SPECS = {
  '.m4a': { ext: '.m4a', label: 'M4A (AAC)', args: ['-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart'] },
  '.aac': { ext: '.m4a', label: 'M4A (AAC)', args: ['-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart'] },
  '.ogg': { ext: '.ogg', label: 'OGG Vorbis', args: ['-c:a', 'libvorbis', '-q:a', '9'] },
  '.oga': { ext: '.ogg', label: 'OGG Vorbis', args: ['-c:a', 'libvorbis', '-q:a', '9'] },
  '.opus': { ext: '.opus', label: 'Opus', args: ['-c:a', 'libopus', '-b:a', '256k'] },
};

export function nativeOutputSpec(originalExt, srcBits = 16) {
  const e = String(originalExt || '').toLowerCase();
  const bits = Number(srcBits) || 16;
  if (e === '.mp3') return { ext: '.mp3', label: 'MP3 320 kbps', bits: null, reuse: 'mp3', args: null };
  if (e === '.wav' || e === '.aiff' || e === '.aif') {
    const aiff = e !== '.wav';
    const fmt = aiff ? 'AIFF' : 'WAV';
    const depth = bits <= 16 ? 16 : bits <= 24 ? 24 : 32;
    const ext = aiff ? '.aiff' : '.wav';
    const label = depth === 32 ? `${fmt} 32-bit float` : `${fmt} ${depth}-bit`;
    if (!aiff && depth === 24) return { ext, label, bits: 24, reuse: 'wav', args: null };
    const codec = depth === 16 ? (aiff ? 'pcm_s16be' : 'pcm_s16le')
      : depth === 24 ? 'pcm_s24be' : (aiff ? 'pcm_f32be' : 'pcm_f32le');
    const args = ['-c:a', codec];
    // Triangular high-pass dither when reducing the 24-bit master to 16-bit PCM.
    if (depth === 16) args.push('-af', 'aresample=osf=s16:dither_method=triangular_hp');
    return { ext, label, bits: depth, reuse: null, args };
  }
  if (e === '.flac') {
    const depth = bits <= 16 ? 16 : 24;
    const args = ['-c:a', 'flac', '-compression_level', '8', '-sample_fmt', depth === 16 ? 's16' : 's32'];
    // Triangular high-pass dither when reducing the 24-bit master to 16-bit.
    if (depth === 16) args.unshift('-af', 'aresample=osf=s16:dither_method=triangular_hp');
    return { ext: '.flac', label: `FLAC ${depth}-bit`, bits: depth, reuse: null, args };
  }
  const spec = NATIVE_SPECS[e];
  if (!spec) return { ext: '.wav', label: 'WAV 24-bit', bits: 24, reuse: 'wav', args: null };
  return { ext: spec.ext, label: spec.label, bits: null, reuse: null, args: spec.args };
}

/**
 * Renders a mastered WAV (24-bit) and MP3 (320 kbps) from the original file.
 * Loudness and true peak are measured and the limiter stage is re-run until the
 * target is reached (within tolerance).
 */
export async function renderMaster({
  original, info, srcAnalysis, params, outWav, outMp3, sourceExt = '.wav', sourceBits = 16, title = '', onStage = async () => {},
}) {
  const work = await mkdtemp(join(tmpdir(), 'masterlab-'));
  const prePath = join(work, 'pre.wav');
  const nativeSpec = nativeOutputSpec(sourceExt, sourceBits);
  // 16-bit / 32-bit float WAV natives live next to the 24-bit master WAV, not on top of it.
  const nativeSuffix = nativeSpec.ext === '.wav' && nativeSpec.bits && nativeSpec.bits !== 24
    ? `_${nativeSpec.bits}bit` : '';
  const outNative = nativeSpec.reuse ? null : outWav.replace(/\.wav$/i, '') + nativeSuffix + nativeSpec.ext;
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
    let prevLufs = null;
    let stall = 0;
    const history = [];
    for (let i = 0; i < 12; i++) {
      attempts++;
      await onStage('limit');
      const lim = lufsToLinear(params.ceiling, marginDb);
      // 4x oversampled true-peak limiting (2x above 96 kHz to stay within 384 kHz):
      // the limiter works on the upsampled signal, then the result is resampled back.
      const overSr = outSr * (outSr <= 96000 ? 4 : 2);
      const finalChain = `volume=${gainDb.toFixed(2)}dB,`
        + `aresample=${overSr}:resampler=soxr:precision=28,`
        + `alimiter=limit=${lim.toFixed(5)}:attack=5:release=80:level=0:latency=1,`
        + `aresample=${outSr}:resampler=soxr:precision=28`;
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
      // If extra gain twice in a row no longer raises loudness, the limiter has hit
      // the material's ceiling (e.g. -6 LUFS requested with 0 dBTP): stop early.
      if (limiterActive && errI > 0.2 && doneTp && prevLufs !== null && i >= 2) {
        stall = final.integratedLufs - prevLufs < 0.02 ? stall + 1 : 0;
        if (stall >= 2) break;
      } else {
        stall = 0;
      }
      prevLufs = final.integratedLufs;
      if (!doneTp) {
        if (overTp > 0.05) marginDb += overTp + 0.08;
        else marginDb = Math.max(0.1, marginDb + (overTp + 0.1) * 0.8);
      }
      if (!doneI) {
        // With the limiter heavily engaged, part of each gain increase is eaten by
        // limiting, so push a little harder when loudness is still too low.
        const push = limiterActive && errI > 0.2 ? 1.4 : 1;
        gainDb += errI * push * (overTp > 0.05 ? 0.9 : 1);
      }
      if (marginDb > 6) marginDb = 6;
    }

    await onStage('mp3');
    const mSr = mp3SampleRate(outSr);
    await run(FFMPEG, [
      '-hide_banner', '-nostdin', '-v', 'error', '-y',
      '-i', outWav, '-vn', '-sn', '-dn',
      '-ar', String(mSr), '-ac', String(outChannels),
      '-c:a', 'libmp3lame', '-b:a', mp3Bitrate(mSr),
      '-metadata', `title=${title || ''}`, '-id3v2_version', '3',
      outMp3,
    ]);

    // Mastered track in the uploaded format as well (FLAC, AIFF, M4A, OGG, Opus…).
    if (outNative) {
      await onStage('native');
      await run(FFMPEG, [
        '-hide_banner', '-nostdin', '-v', 'error', '-y',
        '-i', outWav, '-vn', '-sn', '-dn',
        '-ac', String(outChannels),
        '-metadata', `title=${title || ''}`,
        ...nativeSpec.args,
        outNative,
      ]);
    }

    await onStage('measure');
    const analysis = await analyzeAudio(outWav);
    // True peak / loudness of the lossy encodes: MP3 (and the native lossy format,
    // if any) can overshoot the WAV true peak after encoding.
    const lossy = [];
    try {
      const mm = await measureLoudness(outMp3);
      lossy.push({ label: 'MP3', integratedLufs: mm.integratedLufs, truePeakDb: mm.truePeakDb });
    } catch (err) { console.error('[lossy mp3]', String(err?.message || err).slice(-200)); }
    if (outNative) {
      const nExt = extname(outNative).toLowerCase();
      const nLabel = nExt === '.m4a' ? 'M4A' : nExt === '.ogg' ? 'OGG' : nExt === '.opus' ? 'Opus' : null;
      if (nLabel) {
        try {
          const mn = await measureLoudness(outNative);
          lossy.push({ label: nLabel, integratedLufs: mn.integratedLufs, truePeakDb: mn.truePeakDb });
        } catch (err) { console.error('[lossy native]', String(err?.message || err).slice(-200)); }
      }
    }
    if (lossy.length) analysis.lossy = lossy;
    const nativeFile = nativeSpec.reuse === 'wav' ? basename(outWav)
      : nativeSpec.reuse === 'mp3' ? basename(outMp3) : basename(outNative);
    return {
      final, pre, analysis, attempts, history, outSr, outChannels,
      mp3SampleRate: mSr,
      native: { file: nativeFile, ext: nativeSpec.ext, label: nativeSpec.label, bits: nativeSpec.bits ?? null },
    };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

export { clamp };
