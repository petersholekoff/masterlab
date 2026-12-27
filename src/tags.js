import { existsSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import { extname } from 'node:path';
import { FFMPEG, run } from './audio/analyze.js';

export const TAG_FIELDS = ['title', 'artist', 'album', 'year', 'genre', 'track', 'comment'];

const TAG_LIMITS = {
  title: 120, artist: 120, album: 120, year: 12, genre: 60, track: 12, comment: 300,
};

export function normalizeTags(input, fallbackTitle = '') {
  const out = {};
  for (const k of TAG_FIELDS) {
    const raw = input && typeof input === 'object' ? input[k] : '';
    out[k] = String(raw ?? '').trim().slice(0, TAG_LIMITS[k]);
  }
  if (!out.title) out.title = String(fallbackTitle || '').trim().slice(0, TAG_LIMITS.title);
  return out;
}

// Maps tags read from the uploaded file to the editor's standard fields.
export function tagsFromSource(sourceTags, title) {
  const s = sourceTags || {};
  const pick = (...keys) => {
    for (const k of keys) {
      if (s[k] !== undefined && String(s[k]).trim() !== '') return String(s[k]).trim();
    }
    return '';
  };
  return normalizeTags({
    title: title || pick('title'),
    artist: pick('artist', 'album_artist', 'albumartist', 'author'),
    album: pick('album'),
    year: pick('date', 'year'),
    genre: pick('genre'),
    track: pick('track'),
    comment: pick('comment', 'description'),
  }, title);
}

// Cover art can be embedded in MP3 (ID3), FLAC and M4A containers.
const COVER_SUPPORTED = new Set(['.mp3', '.flac', '.m4a']);

// Rewrites the file (stream copy, no re-encode) with the given tags and optional cover.
export async function embedTagsInFile(file, tags, coverPath = null) {
  const ext = extname(file).toLowerCase();
  const useCover = !!coverPath && existsSync(coverPath) && COVER_SUPPORTED.has(ext);
  const tmp = file.replace(/(\.[^.]+)$/, '.tags$1');
  const args = ['-hide_banner', '-nostdin', '-v', 'error', '-y', '-i', file];
  if (useCover) args.push('-i', coverPath);
  args.push('-map', '0:a');
  if (useCover) args.push('-map', '1:v:0');
  args.push('-c', 'copy', '-map_metadata', '-1');
  const meta = [
    ['title', tags.title], ['artist', tags.artist], ['album', tags.album],
    ['date', tags.year], ['genre', tags.genre], ['track', tags.track], ['comment', tags.comment],
  ];
  for (const [k, v] of meta) {
    const s = String(v ?? '').trim();
    if (s) args.push('-metadata', `${k}=${s}`);
  }
  if (ext === '.mp3') {
    args.push('-id3v2_version', '3');
    if (useCover) args.push('-metadata:s:v', 'title=Album cover', '-metadata:s:v', 'comment=Cover (front)');
  }
  if (useCover) args.push('-disposition:v:0', 'attached_pic');
  if (ext === '.m4a') args.push('-movflags', '+faststart');
  args.push(tmp);
  await run(FFMPEG, args);
  await rename(tmp, file);
}

// Applies the tags (and cover) to every mastered file on disk. Failures on one
// container are logged and do not stop the others.
export async function embedProjectTags({ masterFiles, tags, coverPath = null }) {
  const seen = new Set();
  for (const file of masterFiles) {
    if (!file || seen.has(file)) continue;
    seen.add(file);
    try {
      await embedTagsInFile(file, tags, coverPath);
    } catch (err) {
      console.error(`[tags] ${file}:`, String(err?.message || err).slice(-300));
    }
  }
}
