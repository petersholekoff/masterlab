import { spawn } from 'node:child_process';
import { createFft } from './fft.js';

export const FFMPEG = process.env.FFMPEG_BIN || 'ffmpeg';
export const FFPROBE = process.env.FFPROBE_BIN || 'ffprobe';

export const BAND_CENTERS = [
  25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800,
  1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000,
];

const ANALYSIS_SR = 44100;
const FFT_SIZE = 8192;
const HOP = 4096;
const MAX_ANALYSIS_SECONDS = 360;

export function run(cmd, args, { binary = false, maxBuffer = 64 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    let outLen = 0;
    let errLen = 0;
    child.stdout.on('data', (d) => {
      outLen += d.length;
      if (outLen <= maxBuffer) out.push(d);
    });
    child.stderr.on('data', (d) => {
      errLen += d.length;
      if (errLen <= 1024 * 1024) err.push(d);
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      const stdout = Buffer.concat(out);
      const stderr = Buffer.concat(err).toString('utf8');
      if (code !== 0) {
        const e = new Error(`${cmd} exited with code ${code ?? signal}: ${stderr.slice(-600)}`);
        e.code = code;
        e.stderr = stderr;
        return reject(e);
      }
      resolve({ stdout: binary ? stdout : stdout.toString('utf8'), stderr });
    });
  });
}

export async function probe(file) {
  const { stdout } = await run(FFPROBE, [
    '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file,
  ]);
  const info = JSON.parse(stdout);
  const stream = (info.streams || []).find((s) => s.codec_type === 'audio');
  if (!stream) throw new Error('Файлът не съдържа аудио поток.');
  const duration = Number(info.format?.duration || stream.duration || 0);
  const sampleRate = Number(stream.sample_rate || 44100);
  const channels = Number(stream.channels || 2);
  const bits = Number(stream.bits_per_sample || stream.bits_per_raw_sample || 0);
  return {
    duration,
    sampleRate,
    channels,
    bits,
    codec: stream.codec_name,
    format: info.format?.format_name || '',
    bitrate: Number(info.format?.bit_rate || 0),
  };
}

// Reads standard tags from any audio file (container-level and stream-level).
export async function probeTags(file) {
  try {
    const { stdout } = await run(FFPROBE, ['-v', 'error', '-show_entries', 'format_tags:stream_tags', '-of', 'json', file]);
    const j = JSON.parse(stdout);
    const tags = {};
    const add = (obj) => {
      for (const [k, v] of Object.entries(obj || {})) {
        const key = k.toLowerCase();
        if (!(key in tags) && v !== undefined && v !== null) tags[key] = String(v);
      }
    };
    add(j.format?.tags);
    for (const s of j.streams || []) add(s.tags);
    return tags;
  } catch {
    return {};
  }
}

export function parseEbur128(stderr) {
  const grab = (re) => {
    const m = stderr.match(re);
    return m ? Number(m[1]) : null;
  };
  let integratedLufs = grab(/Integrated loudness:\s*\n\s*I:\s+(-?[\d.]+)\s+LUFS/);
  const lra = grab(/Loudness range:\s*\n\s*LRA:\s+(-?[\d.]+)\s+LU/);
  const truePeakDb = grab(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+)\s+dBFS/);
  let rmsDb = null;
  const overallIdx = stderr.lastIndexOf('Overall');
  if (overallIdx >= 0) {
    const m = stderr.slice(overallIdx).match(/RMS level dB:\s+(-?[\d.]+)/);
    if (m) rmsDb = Number(m[1]);
  }
  if (integratedLufs === null || !Number.isFinite(integratedLufs)) {
    // Very short or near-silent material: fall back to RMS-based estimate.
    integratedLufs = rmsDb !== null ? rmsDb - 0.7 : -70;
  }
  if (rmsDb === null && integratedLufs !== null) rmsDb = integratedLufs + 0.7;
  return {
    integratedLufs: round2(integratedLufs),
    lra: lra !== null && Number.isFinite(lra) ? round2(lra) : 0,
    truePeakDb: truePeakDb !== null && Number.isFinite(truePeakDb) ? round2(truePeakDb) : -99,
    rmsDb: round2(rmsDb ?? -70),
  };
}

export async function measureLoudness(file) {
  const { stderr } = await run(FFMPEG, [
    '-hide_banner', '-nostats', '-nostdin', '-i', file,
    '-vn', '-sn', '-dn',
    '-af', 'ebur128=peak=true:framelog=quiet,astats=metadata=0:reset=0:measure_perchannel=none:measure_overall=RMS_level+Peak_level',
    '-f', 'null', '-',
  ]);
  return parseEbur128(stderr);
}

export async function decodePcm(file, { channels = 2, sampleRate = ANALYSIS_SR, maxSeconds = MAX_ANALYSIS_SECONDS } = {}) {
  const { stdout } = await run(FFMPEG, [
    '-v', 'error', '-nostdin', '-i', file,
    '-t', String(maxSeconds), '-vn', '-sn', '-dn',
    '-ac', String(channels), '-ar', String(sampleRate),
    '-f', 'f32le', '-acodec', 'pcm_f32le', 'pipe:1',
  ], { binary: true, maxBuffer: 512 * 1024 * 1024 });
  const usable = stdout.length - (stdout.length % 4);
  // Copy into an aligned Float32Array
  const f32 = new Float32Array(usable / 4);
  Buffer.from(f32.buffer).set(stdout.subarray(0, usable));
  return { samples: f32, sampleRate };
}

// Long-term average spectrum in 1/3-octave bands + stereo statistics.
export function spectrumFromPcm(samples, sampleRate, { isMono = false, channels = 2 } = {}) {
  const framesTotal = Math.max(0, Math.floor((samples.length / channels - FFT_SIZE) / HOP) + 1);
  const nBands = BAND_CENTERS.length;
  const sums = new Float64Array(nBands);
  if (framesTotal <= 0) {
    return {
      centers: BAND_CENTERS.slice(),
      bandsDb: BAND_CENTERS.map(() => -90),
      bandsNorm: BAND_CENTERS.map(() => 0),
      correlation: 1,
      sideMidDb: -90,
      isMono: true,
      frames: 0,
    };
  }

  // Frame energy for silencing gate
  const energies = new Float64Array(framesTotal);
  const frameLen = FFT_SIZE * channels;
  for (let f = 0; f < framesTotal; f++) {
    const start = f * HOP * channels;
    let e = 0;
    for (let i = 0; i < frameLen; i += channels) {
      const v = channels === 2 ? (samples[start + i] + samples[start + i + 1]) * 0.5 : samples[start + i];
      e += v * v;
    }
    energies[f] = e / FFT_SIZE;
  }
  let eSum = 0;
  for (let f = 0; f < framesTotal; f++) eSum += energies[f];
  const eMean = eSum / framesTotal;
  const gate = Math.max(eMean * 0.0001, 1e-12); // -40 dB relative to mean frame power

  const fft = createFft(FFT_SIZE);
  const win = new Float64Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (FFT_SIZE - 1));
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const half = FFT_SIZE / 2;

  // Precompute FFT bin -> band index
  const binBand = new Int16Array(half + 1).fill(-1);
  const edges = BAND_CENTERS.map((c) => [c / Math.pow(2, 1 / 6), c * Math.pow(2, 1 / 6)]);
  for (let k = 1; k <= half; k++) {
    const freq = k * sampleRate / FFT_SIZE;
    for (let b = 0; b < nBands; b++) {
      if (freq >= edges[b][0] && freq < edges[b][1]) { binBand[k] = b; break; }
    }
  }

  let usedFrames = 0;
  for (let f = 0; f < framesTotal; f++) {
    if (energies[f] < gate) continue;
    usedFrames++;
    const start = f * HOP * channels;
    for (let i = 0; i < FFT_SIZE; i++) {
      const idx = start + i * channels;
      const v = channels === 2 ? (samples[idx] + samples[idx + 1]) * 0.5 : samples[idx];
      re[i] = v * win[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let k = 1; k <= half; k++) {
      const b = binBand[k];
      if (b >= 0) sums[b] += re[k] * re[k] + im[k] * im[k];
    }
  }
  if (usedFrames === 0) usedFrames = 0;

  // Average band power and normalize to dB (per band), then mean-normalize shape.
  const normDiv = Math.max(1, FFT_SIZE * FFT_SIZE * usedFrames);
  const bandsDb = [];
  for (let b = 0; b < nBands; b++) {
    bandsDb.push(round2(10 * Math.log10(sums[b] / normDiv + 1e-25)));
  }
  const mean = bandsDb.reduce((a, v) => a + v, 0) / nBands;
  const bandsNorm = bandsDb.map((v) => round2(v - mean));

  // Stereo statistics
  let correlation = 1;
  let sideMidDb = -90;
  if (!isMono && channels === 2) {
    const n = Math.floor(samples.length / 2);
    let ll = 0, rr = 0, lr = 0, mm = 0, ss = 0;
    const step = n > 2_000_000 ? 2 : 1;
    for (let i = 0; i < n; i += step) {
      const l = samples[i * 2];
      const r = samples[i * 2 + 1];
      ll += l * l; rr += r * r; lr += l * r;
      const m = (l + r) * 0.5, s = (l - r) * 0.5;
      mm += m * m; ss += s * s;
    }
    const denom = Math.sqrt(ll * rr);
    correlation = denom > 1e-12 ? lr / denom : 1;
    sideMidDb = 10 * Math.log10((ss + 1e-12) / (mm + 1e-12));
  }

  return {
    centers: BAND_CENTERS.slice(),
    bandsDb,
    bandsNorm,
    correlation: round2(Math.max(-1, Math.min(1, correlation))),
    sideMidDb: round2(sideMidDb),
    isMono: isMono || correlation > 0.9995,
    frames: usedFrames,
  };
}

// Time-domain envelope for charts and clipping detection: peak amplitude, RMS level
// (dBFS) per time bucket, plus clipped-sample statistics and a per-bucket clip flag.
export function envelopeFromPcm(samples, sampleRate, channels = 2, buckets = 240) {
  const frames = Math.floor(samples.length / channels);
  if (frames <= 0) {
    return { wavePeaks: [], levelDb: [], clipBuckets: [], clip: null, analyzedSeconds: 0 };
  }
  const CLIP_LEVEL = 0.999; // ~ -0.009 dBFS: full-scale samples (hard clip / digital max)
  const wavePeaks = new Array(buckets).fill(0);
  const levelDb = new Array(buckets).fill(-72);
  const clipBuckets = new Array(buckets).fill(0);
  let clippedSamples = 0;
  let runFrames = 0;
  let clipRuns = 0;
  let flatTopFrames = 0;
  let maxRunFrames = 0;

  for (let b = 0; b < buckets; b++) {
    const start = Math.floor((b * frames) / buckets);
    const end = Math.min(frames, Math.max(start + 1, Math.floor(((b + 1) * frames) / buckets)));
    let peak = 0;
    let sumSq = 0;
    let n = 0;
    let bucketClips = 0;
    for (let i = start; i < end; i++) {
      const idx = i * channels;
      let frameClipped = false;
      if (channels === 2) {
        const l = samples[idx];
        const r = samples[idx + 1];
        const al = Math.abs(l);
        const ar = Math.abs(r);
        if (al >= CLIP_LEVEL) { clippedSamples++; bucketClips++; frameClipped = true; }
        if (ar >= CLIP_LEVEL) { clippedSamples++; bucketClips++; frameClipped = true; }
        if (al > peak) peak = al;
        if (ar > peak) peak = ar;
        sumSq += (l * l + r * r) * 0.5;
      } else {
        const v = samples[idx];
        const av = Math.abs(v);
        if (av >= CLIP_LEVEL) { clippedSamples++; bucketClips++; frameClipped = true; }
        if (av > peak) peak = av;
        sumSq += v * v;
      }
      n++;
      if (frameClipped) {
        runFrames++;
        if (runFrames > maxRunFrames) maxRunFrames = runFrames;
      } else if (runFrames > 0) {
        // Flat tops of 3+ consecutive full-scale frames are hard clipping plateaus.
        if (runFrames >= 3) { clipRuns++; flatTopFrames += runFrames; }
        runFrames = 0;
      }
    }
    wavePeaks[b] = Math.round(Math.min(peak, 2) * 1000) / 1000;
    const rms = n > 0 ? Math.sqrt(sumSq / n) : 0;
    levelDb[b] = Math.round(Math.max(-72, 20 * Math.log10(rms + 1e-9)) * 10) / 10;
    clipBuckets[b] = bucketClips > 0 ? 1 : 0;
  }
  if (runFrames >= 3) { clipRuns++; flatTopFrames += runFrames; }

  const totalSamples = frames * channels;
  return {
    wavePeaks,
    levelDb,
    clipBuckets,
    clip: {
      clippedSamples,
      // Percent with 6 decimals: even a single clipped sample in a long song stays visible.
      clippedPercent: Math.round((clippedSamples / totalSamples) * 1e8) / 1e6,
      clipRuns,
      flatTopPercent: Math.round((flatTopFrames / frames) * 1e8) / 1e6,
      maxRunMs: Math.round((maxRunFrames / sampleRate) * 10000) / 100,
    },
    analyzedSeconds: Math.round((frames / sampleRate) * 100) / 100,
  };
}

// Fast envelope-only pass (no loudness/FFT) used to backfill older projects.
export async function analyzeEnvelope(file) {
  const pcm = await decodePcm(file, { channels: 2, sampleRate: ANALYSIS_SR });
  return envelopeFromPcm(pcm.samples, pcm.sampleRate, 2);
}

export async function analyzeAudio(file, info = null) {
  const meta = info || await probe(file);
  const isMono = meta.channels === 1;
  const [loudness, pcm] = await Promise.all([
    measureLoudness(file),
    decodePcm(file, { channels: 2, sampleRate: ANALYSIS_SR }),
  ]);
  const spectrum = spectrumFromPcm(pcm.samples, pcm.sampleRate, { isMono, channels: 2 });
  const envelope = envelopeFromPcm(pcm.samples, pcm.sampleRate, 2);
  const result = {
    duration: round2(meta.duration),
    sampleRate: meta.sampleRate,
    channels: meta.channels,
    codec: meta.codec,
    bits: meta.bits,
    ...loudness,
    ...spectrum,
    ...envelope,
  };
  // Peak-to-loudness ratio: how much headroom sits between loudness and true peak.
  // Very low values mean heavy limiting / risk of audible distortion.
  if (result.clip) {
    result.clip.plr = round2(result.truePeakDb - result.integratedLufs);
  }
  return result;
}

export function round2(v) { return Math.round(v * 100) / 100; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
