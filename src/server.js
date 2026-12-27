import express from 'express';
import multer from 'multer';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';
import {
  ROOT, DATA_DIR, UPLOAD_DIR, REF_DIR, MASTER_DIR, COVER_DIR, db,
  getProject, listProjects, updateProject, deleteProjectRow,
} from './db.js';
import {
  authMiddleware, requireAuth, registerHandler, loginHandler, logoutHandler,
} from './auth.js';
import { probe, probeTags } from './audio/analyze.js';
import { fixOriginalName } from './names.js';
import { PRESETS, sanitizeParams } from './audio/params.js';
import { normalizeTags, tagsFromSource, embedProjectTags } from './tags.js';
import { enqueueProject, recoverJobs, removeProjectFiles, queueState, backfillEnvelopes } from './jobs.js';

const COVER_MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const COVER_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_COVER_MB = 8;

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || 300);
const MAX_DURATION_SEC = 1800;
const AUDIO_EXTS = ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.aif', '.aiff'];
const MIME = {
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.m4a': 'audio/mp4',
  '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg',
  '.aif': 'audio/aiff', '.aiff': 'audio/aiff',
};

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  // SAMEORIGIN so the studio can be embedded in a same-origin host platform (iframe),
  // while other sites still cannot frame it.
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
  );
  next();
});
app.use(express.json({ limit: '256kb' }));
app.use(authMiddleware);

// ---------- helpers ----------
function parseJson(s) {
  if (!s) return null;
  try { return JSON.parse(s); } catch { return null; }
}

function audioInfo(a) {
  if (!a) return null;
  return {
    duration: a.duration, sampleRate: a.sampleRate, channels: a.channels, codec: a.codec, bits: a.bits,
    integratedLufs: a.integratedLufs, lra: a.lra, truePeakDb: a.truePeakDb, rmsDb: a.rmsDb,
    correlation: a.correlation, sideMidDb: a.sideMidDb, isMono: a.isMono,
    centers: a.centers, bandsNorm: a.bandsNorm,
    wavePeaks: a.wavePeaks || null, levelDb: a.levelDb || null, analyzedSeconds: a.analyzedSeconds || null,
    clip: a.clip || null, clipBuckets: a.clipBuckets || null,
    lossy: Array.isArray(a.lossy) ? a.lossy : null,
  };
}

function fileSize(path) {
  try { return existsSync(path) ? statSync(path).size : 0; } catch { return 0; }
}

function projectDTO(p) {
  const src = parseJson(p.analysis_json);
  const ref = parseJson(p.ref_analysis_json);
  const master = parseJson(p.master_analysis_json);
  const params = parseJson(p.params_json);
  const auto = parseJson(p.auto_params_json);
  const hasMaster = p.status === 'done' && !!p.master_wav && !!p.master_mp3;
  return {
    id: p.id,
    title: p.title,
    originalName: p.original_name,
    referenceName: p.ref_name || null,
    mode: p.mode,
    preset: p.preset,
    status: p.status,
    stage: p.stage,
    error: p.error || null,
    duration: p.duration,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
    source: audioInfo(src),
    reference: ref ? { ...audioInfo(ref), name: p.ref_name || null } : null,
    master: master ? audioInfo(master) : null,
    params,
    autoParams: auto,
    files: hasMaster ? (() => {
      const nativeFile = nativeMasterFile(p);
      return {
        wavBytes: fileSize(join(MASTER_DIR, p.master_wav)),
        mp3Bytes: fileSize(join(MASTER_DIR, p.master_mp3)),
        nativeBytes: fileSize(join(MASTER_DIR, nativeFile)),
        nativeExt: extname(nativeFile).toLowerCase(),
        nativeBits: nativeBitsFor(p, nativeFile),
        originalBytes: fileSize(join(UPLOAD_DIR, p.original_path)),
        // Audio cache-busting only changes when the master audio itself is re-rendered,
        // not when tags/cover are edited.
        version: Date.parse(p.master_version || p.updated_at) || Date.now(),
      };
    })() : null,
    tags: normalizeTags(parseJson(p.tags_json) || {}, p.title),
    hasCover: !!p.cover_path,
  };
}

// Re-applies the stored tags (+cover) to the already rendered master files on disk.
async function retagProjectMasters(p) {
  if (!p || p.status !== 'done' || !p.master_wav) return;
  const files = [p.master_wav, p.master_mp3, p.master_native || p.master_wav]
    .filter(Boolean)
    .map((f) => join(MASTER_DIR, f));
  const coverPath = p.cover_path ? join(COVER_DIR, p.cover_path) : null;
  await embedProjectTags({
    masterFiles: files,
    tags: normalizeTags(parseJson(p.tags_json) || {}, p.title),
    coverPath,
  });
}

function nativeBitsFor(p, nativeFile) {
  // The 24-bit WAV master itself (legacy native or WAV 24 sources).
  if (nativeFile === p.master_wav) return 24;
  if (p.master_native) return p.master_native_bits ?? null;
  return null;
}

function masterSuffix(ext, bits) {
  if ((ext === '.wav' || ext === '.flac' || ext === '.aiff') && bits) return ` - master ${bits}-bit${ext}`;
  return ` - master${ext}`;
}

// Master file in the same format as the uploaded song (older projects fall back
// to WAV, or MP3 for MP3 sources).
function nativeMasterFile(p) {
  if (p.master_native) return p.master_native;
  const ext = extname(p.original_path || '').toLowerCase();
  return ext === '.mp3' ? p.master_mp3 : p.master_wav;
}

function projectListItem(p) {
  const master = parseJson(p.master_analysis_json);
  const params = parseJson(p.params_json);
  return {
    id: p.id, title: p.title, originalName: p.original_name, referenceName: p.ref_name || null,
    mode: p.mode, preset: p.preset, status: p.status, stage: p.stage, error: p.error || null,
    duration: p.duration, createdAt: p.created_at, updatedAt: p.updated_at,
    targetLufs: params?.targetLufs ?? null,
    lufs: master?.integratedLufs ?? null,
    truePeakDb: master?.truePeakDb ?? null,
    hasMaster: !!p.has_master,
  };
}

function getOwnedProject(req, res) {
  const p = getProject(req.params.id);
  if (!p || p.user_id !== req.user.id) {
    res.status(404).json({ error: 'not_found' });
    return null;
  }
  return p;
}

function safeFileName(title, fallback, suffix = '') {
  let base = String(title || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!base) base = fallback || 'master';
  return `${base}${suffix}`;
}

// ---------- upload ----------
const storage = multer.diskStorage({
  destination(_req, file, cb) {
    cb(null, file.fieldname === 'reference' ? REF_DIR : UPLOAD_DIR);
  },
  filename(_req, file, cb) {
    const ext = extname(file.originalname || '').toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 2, fields: 10 },
  fileFilter(_req, file, cb) {
    const ext = extname(file.originalname || '').toLowerCase();
    if (!AUDIO_EXTS.includes(ext)) return cb(Object.assign(new Error('bad_type'), { code: 'bad_type' }));
    cb(null, true);
  },
});
const uploadFields = upload.fields([{ name: 'file', maxCount: 1 }, { name: 'reference', maxCount: 1 }]);

async function cleanupUploads(files) {
  if (!files) return;
  for (const list of Object.values(files)) {
    for (const f of list) await unlink(f.path).catch(() => {});
  }
}

// ---------- API ----------
app.get('/api/config', (_req, res) => {
  res.json({
    presets: Object.values(PRESETS).map((p) => ({ ...p })),
    maxUploadMb: MAX_UPLOAD_MB,
    formats: AUDIO_EXTS,
    queue: queueState(),
  });
});

app.post('/api/auth/register', registerHandler);
app.post('/api/auth/login', loginHandler);
app.post('/api/auth/logout', logoutHandler);
app.get('/api/auth/me', (req, res) => res.json({ user: req.user || null }));

app.get('/api/projects', requireAuth, (req, res) => {
  res.json({ projects: listProjects(req.user.id).map(projectListItem) });
});

app.post('/api/projects', requireAuth, (req, res, next) => {
  uploadFields(req, res, (err) => {
    if (err) return next(err);
    handleCreateProject(req, res).catch(next);
  });
});

async function handleCreateProject(req, res) {
  const files = req.files || {};
  const file = files.file?.[0];
  const ref = files.reference?.[0];
  const fail = async (status, error) => {
    await cleanupUploads(files);
    return res.status(status).json({ error });
  };
  if (!file) return fail(400, 'missing_file');
  const body = req.body || {};
  const preset = PRESETS[body.preset] ? body.preset : 'standard';
  // Optional first-render settings remembered by the browser (applied on top of the auto values).
  let firstParams = null;
  if (typeof body.params === 'string' && body.params.length <= 4096) {
    try {
      const o = JSON.parse(body.params);
      if (o && typeof o === 'object' && !Array.isArray(o)) firstParams = JSON.stringify(o);
    } catch { /* ignore malformed */ }
  }

  let info;
  try {
    info = await probe(file.path);
  } catch {
    return fail(400, 'bad_audio');
  }
  if (!(info.duration >= 1 && info.duration <= MAX_DURATION_SEC)) return fail(400, 'bad_duration');
  if (!(info.channels >= 1 && info.channels <= 8)) return fail(400, 'bad_audio');

  if (ref) {
    try {
      const refInfo = await probe(ref.path);
      if (!(refInfo.duration >= 1)) return fail(400, 'bad_reference');
    } catch {
      return fail(400, 'bad_reference');
    }
  }

  const id = randomBytes(9).toString('base64url');
  const originalName = fixOriginalName(file.originalname || file.filename);
  const refName = ref ? fixOriginalName(ref.originalname || 'reference') : null;
  const origBase = basename(originalName || 'song', extname(originalName || '')).trim();
  const title = String(body.title || '').trim().slice(0, 120) || origBase.slice(0, 120) || 'Без заглавие';
  // Pre-fill the standard tags from the uploaded file (artist, album, genre…) so the
  // mastered downloads keep the song's metadata.
  const tags = tagsFromSource(await probeTags(file.path), title);
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO projects (id, user_id, title, original_name, original_path, ref_name, ref_path,
      meta_json, tags_json, first_params_json, preset, mode, status, stage, duration, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 'queued', ?, ?, ?)
  `).run(
    id, req.user.id, title, originalName, file.filename,
    refName, ref ? ref.filename : null,
    JSON.stringify(info), JSON.stringify(tags), firstParams, preset, ref ? 'reference' : 'auto',
    info.duration, now, now,
  );
  enqueueProject(id);
  res.status(201).json({ project: projectDTO(getProject(id)) });
}

app.get('/api/projects/:id', requireAuth, (req, res) => {
  const p = getOwnedProject(req, res);
  if (!p) return;
  res.json({ project: projectDTO(p) });
});

app.post('/api/projects/:id/render', requireAuth, (req, res) => {
  const p = getOwnedProject(req, res);
  if (!p) return;
  if (p.status === 'processing' || p.status === 'queued') {
    return res.status(409).json({ error: 'busy' });
  }
  const base = parseJson(p.params_json) || parseJson(p.auto_params_json);
  if (!base) return res.status(409).json({ error: 'not_ready' });
  const params = sanitizeParams(req.body || {}, base);
  updateProject(p.id, {
    params_json: JSON.stringify(params),
    preset: params.preset,
    status: 'queued',
    stage: 'queued',
    error: null,
    updated_at: new Date().toISOString(),
  });
  enqueueProject(p.id);
  res.json({ project: projectDTO(getProject(p.id)) });
});

app.delete('/api/projects/:id', requireAuth, async (req, res) => {
  const p = getOwnedProject(req, res);
  if (!p) return;
  if (p.status === 'processing' || p.status === 'queued') {
    return res.status(409).json({ error: 'busy' });
  }
  deleteProjectRow(p.id);
  await removeProjectFiles(p);
  res.json({ ok: true });
});

// ---- standard tags & cover art ----
const coverUpload = multer({
  storage: multer.diskStorage({
    destination(_req, _file, cb) { cb(null, COVER_DIR); },
    filename(_req, file, cb) {
      const ext = extname(file.originalname || '').toLowerCase();
      cb(null, `${randomUUID()}${COVER_EXTS.includes(ext) ? ext : '.jpg'}`);
    },
  }),
  limits: { fileSize: MAX_COVER_MB * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    const ok = /^image\/(jpeg|png|webp)$/i.test(file.mimetype || '')
      && COVER_EXTS.includes(extname(file.originalname || '').toLowerCase());
    if (!ok) return cb(Object.assign(new Error('bad_cover'), { code: 'bad_cover' }));
    cb(null, true);
  },
});

app.put('/api/projects/:id/tags', requireAuth, async (req, res) => {
  const p = getOwnedProject(req, res);
  if (!p) return;
  if (p.status === 'processing' || p.status === 'queued') return res.status(409).json({ error: 'busy' });
  const incoming = { ...(parseJson(p.tags_json) || {}), ...(req.body || {}) };
  const tags = normalizeTags(incoming, p.title);
  updateProject(p.id, {
    tags_json: JSON.stringify(tags),
    title: tags.title,
    updated_at: new Date().toISOString(),
  });
  await retagProjectMasters(getProject(p.id));
  res.json({ project: projectDTO(getProject(p.id)) });
});

app.put('/api/projects/:id/cover', requireAuth, (req, res, next) => {
  coverUpload.single('cover')(req, res, (err) => {
    if (err) return next(err);
    handleCoverUpload(req, res).catch(next);
  });
});

async function handleCoverUpload(req, res) {
  const p = getOwnedProject(req, res);
  if (!p) {
    if (req.file) await unlink(req.file.path).catch(() => {});
    return;
  }
  if (!req.file) return res.status(400).json({ error: 'bad_cover' });
  if (p.status === 'processing' || p.status === 'queued') {
    await unlink(req.file.path).catch(() => {});
    return res.status(409).json({ error: 'busy' });
  }
  const old = p.cover_path;
  updateProject(p.id, { cover_path: req.file.filename, updated_at: new Date().toISOString() });
  if (old && old !== req.file.filename) await unlink(join(COVER_DIR, old)).catch(() => {});
  await retagProjectMasters(getProject(p.id));
  res.json({ project: projectDTO(getProject(p.id)) });
}

app.delete('/api/projects/:id/cover', requireAuth, async (req, res) => {
  const p = getOwnedProject(req, res);
  if (!p) return;
  if (p.status === 'processing' || p.status === 'queued') return res.status(409).json({ error: 'busy' });
  const old = p.cover_path;
  if (old) {
    updateProject(p.id, { cover_path: null, updated_at: new Date().toISOString() });
    await unlink(join(COVER_DIR, old)).catch(() => {});
    await retagProjectMasters(getProject(p.id));
  }
  res.json({ project: projectDTO(getProject(p.id)) });
});

app.get('/api/projects/:id/audio/:kind', requireAuth, (req, res) => {
  const p = getOwnedProject(req, res);
  if (!p) return;
  const kind = req.params.kind;
  const download = req.query.download === '1';
  if (kind === 'cover') {
    if (!p.cover_path) return res.status(404).json({ error: 'not_found' });
    const cpath = join(COVER_DIR, p.cover_path);
    if (!existsSync(cpath)) return res.status(404).json({ error: 'file_missing' });
    const cext = extname(p.cover_path).toLowerCase();
    res.setHeader('Content-Type', COVER_MIME[cext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, no-cache');
    return res.sendFile(cpath, (err) => { if (err && !res.headersSent) res.status(500).end(); });
  }
  let path; let ext; let name;
  if (kind === 'original') {
    path = join(UPLOAD_DIR, p.original_path);
    ext = extname(p.original_path).toLowerCase();
    name = p.original_name || `original${ext}`;
  } else if (kind === 'reference') {
    if (!p.ref_path) return res.status(404).json({ error: 'not_found' });
    path = join(REF_DIR, p.ref_path);
    ext = extname(p.ref_path).toLowerCase();
    name = p.ref_name || `reference${ext}`;
  } else if (kind === 'master' || kind === 'master.mp3' || kind === 'master.wav') {
    if (p.status !== 'done' || !p.master_wav || !p.master_mp3) return res.status(404).json({ error: 'not_ready' });
    const useWav = kind === 'master.wav';
    path = join(MASTER_DIR, useWav ? p.master_wav : p.master_mp3);
    ext = useWav ? '.wav' : '.mp3';
    name = safeFileName(p.title, p.original_name.replace(/\.[^.]+$/, ''), useWav ? ' - master 24-bit.wav' : ' - master.mp3');
  } else if (kind === 'native' || kind === 'master.native') {
    if (p.status !== 'done' || !p.master_wav || !p.master_mp3) return res.status(404).json({ error: 'not_ready' });
    const nativeFile = nativeMasterFile(p);
    path = join(MASTER_DIR, nativeFile);
    ext = extname(nativeFile).toLowerCase();
    name = safeFileName(p.title, p.original_name.replace(/\.[^.]+$/, ''), masterSuffix(ext, nativeBitsFor(p, nativeFile)));
  } else {
    return res.status(400).json({ error: 'bad_kind' });
  }
  if (!existsSync(path)) return res.status(404).json({ error: 'file_missing' });
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, no-cache');
  res.setHeader('Accept-Ranges', 'bytes');
  if (download) {
    res.download(path, name, (err) => { if (err && !res.headersSent) res.status(500).end(); });
  } else {
    res.sendFile(path, (err) => { if (err && !res.headersSent) res.status(500).end(); });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true, queue: queueState() }));

// ---------- errors ----------
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));
app.use((err, req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: /\/cover$/.test(req.path) ? 'cover_too_large' : 'file_too_large' });
  }
  if (err?.code === 'bad_type') return res.status(400).json({ error: 'bad_type' });
  if (err?.code === 'bad_cover') return res.status(400).json({ error: 'bad_cover' });
  if (err?.code === 'LIMIT_UNEXPECTED_FILE' || err?.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({ error: 'bad_upload' });
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' });
  console.error('[server] error:', err);
  if (!res.headersSent) res.status(500).json({ error: 'server_error' });
});

// ---------- static ----------
const PUBLIC_DIR = join(ROOT, 'public');
app.use(express.static(PUBLIC_DIR, { index: 'index.html', maxAge: 0 }));
app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(join(PUBLIC_DIR, 'index.html')));

const recovered = recoverJobs();
app.listen(PORT, HOST, () => {
  console.log(`MasterLab listening on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`data dir: ${DATA_DIR}; recovered jobs: ${recovered}`);
  // Older projects get their waveform/loudness envelopes filled in without blocking startup.
  setTimeout(() => {
    backfillEnvelopes()
      .then((n) => { if (n) console.log(`[backfill] envelopes added to ${n} project(s)`); })
      .catch((err) => console.error('[backfill] failed:', err));
  }, 800);
});
