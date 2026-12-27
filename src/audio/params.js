import { BAND_CENTERS, clamp, round2 } from './analyze.js';

// Built-in tonal target, calibrated from a set of finished masters
// (mean-normalized 1/3-octave spectrum, 25 Hz .. 16 kHz).
export const TARGET_NORM = [
  -13.39, -5.1, 3.49, 6.68, 6.31, 5.42, 5.24, 5.43, 4.74, 3.06, 1.71, 1.02, 0.53,
  1.3, 2.89, 3.21, 2.25, 1.25, 0.42, -0.4, -1.49, -2.9, -3.52, -3.68, -4.13, -4.04,
  -4.01, -5.32, -6.97,
];

export const PRESETS = {
  standard: { id: 'standard', targetLufs: -11, ceiling: -0.2, nameBg: 'Моят стандарт', nameEn: 'My standard', hintBg: '−11 LUFS · −0.2 dBTP', hintEn: '−11 LUFS · −0.2 dBTP' },
  loud: { id: 'loud', targetLufs: -10, ceiling: -0.1, nameBg: 'Плътен', nameEn: 'Loud', hintBg: '−10 LUFS · −0.1 dBTP', hintEn: '−10 LUFS · −0.1 dBTP' },
  streaming: { id: 'streaming', targetLufs: -14, ceiling: -1.0, nameBg: 'Стрийминг', nameEn: 'Streaming', hintBg: 'Стандарт за Spotify/YouTube', hintEn: 'Spotify/YouTube standard' },
  club: { id: 'club', targetLufs: -8.5, ceiling: 0, nameBg: 'Клуб', nameEn: 'Club', hintBg: 'Максимално силно и агресивно', hintEn: 'Maximum loudness and punch' },
  dynamic: { id: 'dynamic', targetLufs: -16, ceiling: -1.0, nameBg: 'Динамичен', nameEn: 'Dynamic', hintBg: 'Повече дъх и динамика', hintEn: 'More breathing room and dynamics' },
};

const N = BAND_CENTERS.length;

function smooth(arr, passes = 1) {
  let a = arr.slice();
  for (let p = 0; p < passes; p++) {
    const b = a.slice();
    for (let i = 1; i < a.length - 1; i++) b[i] = 0.25 * a[i - 1] + 0.5 * a[i] + 0.25 * a[i + 1];
    a = b;
  }
  return a;
}

function roundCurve(gains, step = 0.1) {
  return gains.map((g) => Math.round(g / step) * step);
}

export function autoCurve(srcNorm) {
  const raw = TARGET_NORM.map((t, i) => 0.8 * (t - srcNorm[i]));
  for (let i = 0; i < N; i++) {
    if (i <= 1) raw[i] = clamp(raw[i], -2, 2);
    else if (i <= 3) raw[i] = clamp(raw[i], -3, 3);
    else if (i >= 27) raw[i] = clamp(raw[i], -4.5, 4.5);
    else raw[i] = clamp(raw[i], -4, 4);
    if (Math.abs(raw[i]) < 0.4) raw[i] = 0;
    // Do not try to boost bands that are practically absent in the source.
    if (srcNorm[i] < -25 && raw[i] > 0) raw[i] = Math.min(raw[i], 2);
  }
  return roundCurve(smooth(raw, 1));
}

export function referenceCurve(srcNorm, refNorm) {
  const raw = refNorm.map((r, i) => 0.95 * (r - srcNorm[i]));
  for (let i = 0; i < N; i++) {
    if (i <= 1) raw[i] = clamp(raw[i], -6, 6);
    else raw[i] = clamp(raw[i], -12, 12);
    // Avoid boosting bands that carry almost no energy in the source.
    if (srcNorm[i] < -25 && raw[i] > 0) raw[i] = Math.min(raw[i], 3);
    if (Math.abs(raw[i]) < 0.3) raw[i] = 0;
  }
  return roundCurve(smooth(raw, 2));
}

export function autoCompress(src) {
  return Math.round(clamp(8 + (src.lra - 3) * 4, 8, 50));
}

export function autoParams(src, presetId = 'standard') {
  const preset = PRESETS[presetId] || PRESETS.standard;
  return {
    mode: 'auto',
    preset: preset.id,
    targetLufs: preset.targetLufs,
    ceiling: preset.ceiling,
    low: 0, mid: 0, high: 0,
    compress: autoCompress(src),
    width: 100,
    warmth: 0,
    highpass: 25,
    outSampleRate: 'source',
    curve: autoCurve(src.bandsNorm),
  };
}

export function referenceParams(src, ref) {
  const targetLufs = clamp(Math.round(ref.integratedLufs * 2) / 2, -18, -7);
  const ceiling = clamp(Math.round(ref.truePeakDb * 10) / 10, -1.0, 0);
  let width = 100;
  if (!src.isMono && !ref.isMono) {
    width = clamp(Math.round(100 * Math.pow(10, (ref.sideMidDb - src.sideMidDb) / 20)), 60, 170);
  }
  const lraGap = Math.max(0, src.lra - ref.lra);
  const compress = Math.round(clamp(8 + lraGap * 4.5, 0, 60));
  return {
    mode: 'reference',
    preset: 'reference',
    targetLufs,
    ceiling,
    low: 0, mid: 0, high: 0,
    compress,
    width,
    warmth: 0,
    highpass: 25,
    outSampleRate: 'source',
    curve: referenceCurve(src.bandsNorm, ref.bandsNorm),
    referenceName: ref.title || null,
  };
}

// Sanitize user-editable fields; the tonal curve always comes from the server.
export function sanitizeParams(input, base) {
  const n = (v, lo, hi, dflt) => {
    const x = Number(v);
    return Number.isFinite(x) ? clamp(x, lo, hi) : dflt;
  };
  const out = {
    mode: base.mode,
    preset: typeof input.preset === 'string' && PRESETS[input.preset] ? input.preset : base.preset,
    targetLufs: Math.round(n(input.targetLufs, -20, -6, base.targetLufs) * 10) / 10,
    ceiling: Math.round(n(input.ceiling, -3, 0, base.ceiling) * 10) / 10,
    low: Math.round(n(input.low, -9, 9, base.low) * 10) / 10,
    mid: Math.round(n(input.mid, -9, 9, base.mid) * 10) / 10,
    high: Math.round(n(input.high, -9, 9, base.high) * 10) / 10,
    compress: Math.round(n(input.compress, 0, 100, base.compress)),
    width: Math.round(n(input.width, 50, 180, base.width)),
    warmth: Math.round(n(input.warmth, 0, 100, base.warmth)),
    highpass: Math.round(n(input.highpass, 0, 120, base.highpass)),
    outSampleRate: (() => {
      const v = String(input.outSampleRate ?? base.outSampleRate ?? 'source');
      return OUTPUT_RATES.includes(v) ? v : 'source';
    })(),
    curve: Array.isArray(base.curve) ? base.curve : new Array(N).fill(0),
  };
  if (out.mode === 'reference' && base.referenceName) out.referenceName = base.referenceName;
  return out;
}

export function outputSampleRate(srcSr) {
  if (srcSr < 44100) return 44100;
  return Math.min(srcSr, 192000);
}

// Selectable output sample rates ("source" keeps the source rate, at least 44.1 kHz).
export const OUTPUT_RATES = ['source', '22050', '32000', '44100', '48000', '88200', '96000', '192000'];

export function resolveOutSampleRate(param, srcSr) {
  const s = String(param ?? 'source');
  if (s !== 'source' && OUTPUT_RATES.includes(s)) {
    const n = Number(s);
    if (Number.isFinite(n) && n >= 8000) return n;
  }
  return outputSampleRate(srcSr);
}

const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

export function mp3SampleRate(outSr) {
  if (MP3_RATES.includes(outSr)) return outSr;
  return outSr % 48000 === 0 ? 48000 : 44100;
}

export function mp3Bitrate(mp3Sr) {
  return mp3Sr <= 24000 ? '160k' : '320k';
}

const fmt = (v) => (Math.round(v * 100) / 100).toString();

export function buildCurveFilter(curve, sampleRate = 44100) {
  if (!Array.isArray(curve) || !curve.some((g) => Math.abs(g) >= 0.25)) return null;
  const entries = [];
  for (let i = 0; i < N; i++) entries.push(`entry(${BAND_CENTERS[i]},${fmt(curve[i])})`);
  entries.push(`entry(20000,${fmt(curve[N - 1])})`);
  // firequalizer needs a minimum accuracy that grows with the sample rate.
  const accuracy = sampleRate >= 176400 ? 5 : sampleRate >= 88200 ? 2 : 1;
  return `firequalizer=gain_entry='${entries.join(';')}':delay=0.05:accuracy=${accuracy}:zero_phase=1`;
}

export function buildPreChain(params, src, meta) {
  const filters = [];
  const outSr = resolveOutSampleRate(params.outSampleRate, meta.sampleRate);
  if (outSr !== meta.sampleRate) filters.push(`aresample=${outSr}`);
  if (meta.channels > 2) filters.push('aformat=channel_layouts=stereo');

  if (params.highpass > 0) filters.push(`highpass=f=${params.highpass}:poles=2`);

  const curveFilter = buildCurveFilter(params.curve, outSr);
  if (curveFilter) {
    filters.push(curveFilter);
    // firequalizer shifts the stream by its 50 ms group delay and pads the end
    // (with a matching timestamp offset); trimming end=duration keeps the
    // output sample-exact with the source.
    filters.push(`atrim=start=0:end=${src.duration.toFixed(4)},asetpts=PTS-STARTPTS`);
  }

  if (Math.abs(params.low) >= 0.05) filters.push(`bass=g=${fmt(params.low)}:f=100:t=q:w=0.7`);
  if (Math.abs(params.mid) >= 0.05) filters.push(`equalizer=f=1000:t=q:w=1:g=${fmt(params.mid)}`);
  if (Math.abs(params.high) >= 0.05) filters.push(`treble=g=${fmt(params.high)}:f=10000:t=q:w=0.7`);

  if (params.warmth > 0) {
    const drive = Math.round((params.warmth / 100) * 9 * 10) / 10;
    filters.push(`volume=${fmt(drive)}dB`);
    filters.push('asoftclip=type=tanh:threshold=1:output=1');
    filters.push(`volume=-${fmt(drive)}dB`);
  }

  const comp = compressorSettings(params.compress, src);
  if (comp) {
    filters.push(
      `acompressor=threshold=${comp.threshold.toFixed(5)}:ratio=${comp.ratio.toFixed(2)}` +
      `:attack=${comp.attack.toFixed(1)}:release=${comp.release.toFixed(1)}:knee=6:makeup=1` +
      `:link=average:detection=rms:level_sc=1`,
    );
  }

  if (!src.isMono && meta.channels !== 1 && params.width !== 100) {
    filters.push(`extrastereo=m=${(params.width / 100).toFixed(3)}:c=0`);
  }

  // Every stage can be neutral (e.g. highpass 0, flat curve, no EQ/compressor/width):
  // ffmpeg rejects an empty filter graph, so fall back to a pass-through filter.
  return { filter: filters.length ? filters.join(',') : 'anull', outSr, outChannels: meta.channels >= 2 ? 2 : 1 };
}

export function compressorSettings(compress, src) {
  const c = clamp(compress, 0, 100) / 100;
  if (c <= 0.001) return null;
  const ratio = 1.2 + 3.8 * c;
  const rms = Number.isFinite(src.rmsDb) ? src.rmsDb : -18;
  const thresholdDb = clamp(rms - 2 - 6 * c, -42, -3);
  return {
    threshold: clamp(Math.pow(10, thresholdDb / 20), 0.001, 0.98),
    ratio,
    attack: 20 - 8 * c,
    release: 250 - 100 * c,
  };
}

export function lufsToLinear(ceilingDb, marginDb = 0) {
  return clamp(Math.pow(10, (Math.min(-0.05, ceilingDb - marginDb)) / 20), 0.0625, 0.999);
}

export { round2 };
