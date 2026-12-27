import { unlink } from 'node:fs/promises';
import { extname, join } from 'node:path';
import {
  db, getProject, updateProject, UPLOAD_DIR, REF_DIR, MASTER_DIR, COVER_DIR,
} from './db.js';
import { probe, analyzeAudio, analyzeEnvelope } from './audio/analyze.js';
import { autoParams, referenceParams, sanitizeParams } from './audio/params.js';
import { renderMaster } from './audio/render.js';
import { normalizeTags, embedProjectTags } from './tags.js';

const queue = [];
const queuedIds = new Set();
let running = false;

export function enqueueProject(projectId) {
  if (queuedIds.has(projectId)) return;
  queuedIds.add(projectId);
  queue.push(projectId);
  setImmediate(pump);
}

function pump() {
  if (running) return;
  const id = queue.shift();
  if (!id) return;
  queuedIds.delete(id);
  running = true;
  processProject(id)
    .catch((err) => console.error('[job] unexpected error:', err))
    .finally(() => { running = false; setImmediate(pump); });
}

export function queueState() {
  return { running, pending: queue.length, current: running ? currentId : null };
}
let currentId = null;

async function processProject(id) {
  const p = getProject(id);
  if (!p) return;
  currentId = id;
  const original = join(UPLOAD_DIR, p.original_path);
  let stage = 'analyze';
  const setStage = (s) => { stage = s; updateProject(id, { stage: s }); };
  try {
    updateProject(id, { status: 'processing', stage: 'analyze', error: null });
    const info = JSON.parse(p.meta_json);
    let src;
    let params;

    if (!p.analysis_json) {
      src = await analyzeAudio(original, info);
      updateProject(id, { analysis_json: JSON.stringify(src), duration: src.duration });
      if (p.ref_path && p.ref_path !== '') {
        const refFile = join(REF_DIR, p.ref_path);
        const refInfo = await probe(refFile);
        const ref = await analyzeAudio(refFile, refInfo);
        params = referenceParams(src, { ...ref, title: p.ref_name });
        updateProject(id, {
          mode: 'reference',
          ref_analysis_json: JSON.stringify(ref),
          auto_params_json: JSON.stringify(params),
          params_json: JSON.stringify(params),
        });
      } else {
        const auto = autoParams(src, p.preset);
        params = auto;
        // First-render settings remembered by the browser are applied on top of the
        // automatic values (the tonal curve still comes from the analysis).
        if (p.first_params_json) {
          try { params = sanitizeParams(JSON.parse(p.first_params_json), auto); } catch { /* keep auto */ }
        }
        updateProject(id, {
          mode: 'auto',
          auto_params_json: JSON.stringify(auto),
          params_json: JSON.stringify(params),
        });
      }
    } else {
      src = JSON.parse(p.analysis_json);
      // Older projects were analysed before the chart envelope / clip stats existed: refresh them.
      if (!Array.isArray(src.wavePeaks) || !Array.isArray(src.levelDb) || !src.clip) {
        src = await analyzeAudio(original, info);
        updateProject(id, { analysis_json: JSON.stringify(src), duration: src.duration });
      }
      params = JSON.parse(p.params_json || p.auto_params_json);
    }

    const outWav = `${id}_master.wav`;
    const outMp3 = `${id}_master.mp3`;
    const result = await renderMaster({
      original,
      info,
      srcAnalysis: src,
      params,
      outWav: join(MASTER_DIR, outWav),
      outMp3: join(MASTER_DIR, outMp3),
      sourceExt: extname(p.original_path).toLowerCase(),
      sourceBits: info.bits,
      title: p.title || p.original_name,
      onStage: async (s) => setStage(s),
    });

    // Write the standard tags (and cover art) into the mastered files on disk, so the
    // files keep their metadata after download.
    const tags = normalizeTags(JSON.parse(p.tags_json || 'null') || {}, p.title || p.original_name);
    await embedProjectTags({
      masterFiles: [outWav, outMp3, result.native.file].map((f) => join(MASTER_DIR, f)),
      tags,
      coverPath: p.cover_path ? join(COVER_DIR, p.cover_path) : null,
    });

    updateProject(id, {
      status: 'done',
      stage: 'done',
      error: null,
      params_json: JSON.stringify(params),
      master_analysis_json: JSON.stringify(result.analysis),
      master_wav: outWav,
      master_mp3: outMp3,
      master_native: result.native.file,
      master_native_bits: result.native.bits ?? null,
      master_version: new Date().toISOString(),
      duration: result.analysis.duration,
    });
  } catch (err) {
    console.error(`[job ${id}] failed at stage ${stage}:`, err);
    updateProject(id, {
      status: 'error',
      stage: 'error',
      error: String(err?.message || err).slice(0, 600),
    });
  } finally {
    currentId = null;
  }
}

function needsEnvelope(a) {
  if (!a) return false;
  if (!Array.isArray(a.wavePeaks) || !Array.isArray(a.levelDb) || !a.clip) return true;
  // Inconsistent clip data from earlier rounds (clipped buckets but 0% count).
  if (a.clip.clippedPercent === 0 && a.clip.clipRuns === 0 && Array.isArray(a.clipBuckets) && a.clipBuckets.some(Boolean)) return true;
  return false;
}

// Projects mastered before the waveform/loudness graphs existed have no envelope
// in their stored analysis. Compute it once in the background (source + master).
export async function backfillEnvelopes() {
  const rows = db.prepare(
    "SELECT id, analysis_json, master_analysis_json, original_path, master_wav FROM projects WHERE status = 'done'",
  ).all();
  let updated = 0;
  for (const r of rows) {
    const patch = {};
    try {
      const src = JSON.parse(r.analysis_json || 'null');
      if (src && needsEnvelope(src)) {
        const env = await analyzeEnvelope(join(UPLOAD_DIR, r.original_path));
        const merged = { ...src, ...env };
        if (merged.clip) merged.clip.plr = Math.round((merged.truePeakDb - merged.integratedLufs) * 100) / 100;
        patch.analysis_json = JSON.stringify(merged);
      }
      const master = r.master_analysis_json ? JSON.parse(r.master_analysis_json) : null;
      if (master && r.master_wav && needsEnvelope(master)) {
        const env = await analyzeEnvelope(join(MASTER_DIR, r.master_wav));
        const merged = { ...master, ...env };
        if (merged.clip) merged.clip.plr = Math.round((merged.truePeakDb - merged.integratedLufs) * 100) / 100;
        patch.master_analysis_json = JSON.stringify(merged);
      }
      if (Object.keys(patch).length) {
        updateProject(r.id, patch);
        updated++;
      }
    } catch (err) {
      console.error(`[backfill ${r.id}]`, err.message);
    }
  }
  return updated;
}

export function recoverJobs() {
  const rows = db.prepare("SELECT id, analysis_json FROM projects WHERE status IN ('queued', 'processing')").all();
  for (const r of rows) {
    updateProject(r.id, { status: 'queued', stage: 'queued' });
    enqueueProject(r.id);
  }
  return rows.length;
}

export async function removeProjectFiles(p) {
  const files = [];
  if (p.original_path) files.push(join(UPLOAD_DIR, p.original_path));
  if (p.ref_path) files.push(join(REF_DIR, p.ref_path));
  if (p.master_wav) files.push(join(MASTER_DIR, p.master_wav));
  if (p.master_mp3) files.push(join(MASTER_DIR, p.master_mp3));
  if (p.master_native) files.push(join(MASTER_DIR, p.master_native));
  if (p.cover_path) files.push(join(COVER_DIR, p.cover_path));
  await Promise.all(files.map((f) => unlink(f).catch(() => {})));
}
