# MasterLab

A self-hosted song mastering platform for MP3 / WAV / FLAC / M4A / AAC / OGG / AIFF files.
Upload a song → MasterLab analyses tone, loudness, dynamics and stereo image → masters it automatically
(or matches it to a reference track) → compare A/B → fine-tune by hand → download **24-bit WAV** and **320 kbps MP3**.

The interface is available in Bulgarian and English (use the `BG / EN` switch in the top-right corner).

## Features

- **Automatic mastering** — 1/3-octave tonal correction against a built-in target curve, 3-band EQ, compression, limiting and a LUFS target.
- **Reference matching** — upload a reference song and MasterLab moves the tonal balance (29 bands from 25 Hz to 16 kHz), loudness (LUFS), dynamics (LRA), true-peak ceiling and stereo width toward it.
- **Manual controls** — target loudness, true-peak ceiling, lows / mids / highs, compression, stereo width, warmth (saturation), sub filter.
- **A/B player** — the original and the master play in sync; switch with the buttons or the `A` / `B` keys (`Space` for play/pause).
- **Projects & history** — project list, re-master with new settings, delete.
- **Anonymous mode** — works right away without registration (a shared guest workspace); accounts are optional. Run with `MASTERLAB_GUEST=0` to require login.
- **Ready-to-publish files** — the master is delivered first in the uploaded format **including its bit depth**: WAV 16-bit stays WAV 16-bit (with triangular dither), WAV 24 → WAV 24, WAV 32-bit float → 32-bit float, FLAC 16 → FLAC 16, FLAC 24 → FLAC 24, AIFF 16/24, MP3 320, M4A (AAC), OGG Vorbis, Opus. 24-bit WAV and MP3 320 are always offered as alternatives. The original upload is never modified and can be downloaded untouched.
- **Clipping & distortion monitor** — compares the uploaded song and the master: clipped samples (%), flat-top runs, longest flat top, true peak and peak-to-loudness ratio (PLR) with a Clean / Watch / Distortion verdict. The true-peak check also includes the lossy encodes (MP3, M4A, OGG, Opus), which can overshoot the WAV ceiling after encoding. Clipped regions are painted red on the waveform graph.
- **Standard metadata (tags)** — edit title, artist, album, year, genre, track number and comment, and attach cover art. Tags are pre-filled from the uploaded file's own tags and embedded into the mastered files stored on disk, so downloads keep them (text tags in WAV, AIFF, FLAC, MP3, M4A, OGG, Opus; cover art in MP3, FLAC and M4A). Tags and cover are re-applied automatically after every re-render.
- **Output sample rate** — choose the source rate, standard rates (44.1 / 48 kHz) or Hi-Res / lower rates (88.2 / 96 / 192 kHz, 32 / 22.05 kHz). MP3 follows the chosen rate where the format allows it (up to 48 kHz).
- **Remembers your settings** — the sliders and sample rate of the last render are kept in the browser and applied to new auto-mode uploads (the tonal curve still comes from each song's analysis); reference mode always uses the reference. The default preset is **My standard** (−11 LUFS / −0.2 dBTP).
- **16-bit dither** — native 16-bit WAV, AIFF and FLAC masters are reduced from the 24-bit master with triangular high-pass dither.
- **Progress taskbars** — live progress bars for uploads, every mastering stage (analysis → EQ/compression → limiter → MP3 → final analysis) and downloads.
- **Graphs for source and master** — three tabs in the editor: waveform lanes shown first (source vs master peaks in dBFS), tonal balance (source / master / target curves) and RMS loudness over time, all drawn locally as SVG without external libraries. The waveform and loudness charts have a moving playhead cursor and work as a timeline: click or drag on them to seek. Existing projects get their graph data backfilled automatically on startup.
- **Two languages** — Bulgarian and English interface.

## Quick start

Requirements: **Node.js 22+** (uses the built-in `node:sqlite`) and **ffmpeg / ffprobe** in `PATH`.

```bash
git clone https://github.com/petersholekoff/masterlab.git
cd masterlab
npm install
npm start
# open http://localhost:3000
```

Click “Upload a song” (no registration needed), pick a file and wait for the analysis and mastering to finish (usually 15–35 seconds for a 3–4 minute song).

By default the server listens on `0.0.0.0:3000` (also reachable from a phone on the local network).
Data (SQLite database, uploaded files, masters) is stored in `data/` (git-ignored).

```bash
npm run dev        # restart automatically on code changes
npm run calibrate -- ./masters   # recalculate the tonal target curve from a folder of finished masters
```

## How the mastering works

1. **Source analysis** (`src/audio/analyze.js`)
   - `ffmpeg ebur128=peak=true` + `astats` → integrated LUFS, LRA, true peak, RMS.
   - Decoding to PCM and an in-house FFT (8192, Hann, 50% overlap, silence gate) → long-term spectrum in 29 1/3-octave bands (25 Hz … 16 kHz).
   - Stereo statistics: correlation, mid/side ratio (S/M dB), whether the source is mono.
   - Time-domain envelope: 240 peak and RMS-level buckets for the waveform and loudness-over-time graphs.
   - Clipping detection: full-scale samples (≥ 0.999), flat-top runs of 3+ consecutive clipped frames, per-bucket clip flags for the waveform, and PLR (true peak − integrated LUFS).
2. **Parameter calculation** (`src/audio/params.js`)
   - *Auto*: tonal curve = 0.8 × (target curve − source spectrum), clamped to ±4 dB; compression from LRA; loudness and ceiling from the selected preset.
     The built-in target curve is calibrated from 19 finished masters (`scripts/calibrate-target.mjs`).
   - *Reference*: tonal curve = spectrum(reference) − spectrum(source) (up to ±12 dB), target LUFS and ceiling from the reference, width from the S/M difference, compression from the LRA difference.
3. **Processing chain** (`buildPreChain` in `params.js`)
   `highpass → firequalizer (tonal curve, zero-phase FIR, 50 ms delay, compensated to exact length) → bass / equalizer / treble → [saturation: volume drive → asoftclip tanh → compensation] → acompressor → extrastereo (width)`
4. **Loudness and limiting** (`src/audio/render.js`)
   The pre-master is written as float WAV, measured, the exact gain to the target LUFS is applied and `alimiter` runs **4× oversampled** (soxr up/down-sampling; 2× above 96 kHz) with 5 ms lookahead and latency compensation.
   The result is measured again and gain/margin are corrected iteratively (up to 12 attempts, with extra push while the limiter is heavily engaged) until LUFS is within ±0.2 LU and true peak ≤ ceiling.
5. **Export**: 24-bit WAV + 320 kbps MP3 (libmp3lame) + the uploaded format (FLAC/AIFF/M4A/OGG/Opus, dithered when 16-bit) at the selected output sample rate, then the final analysis for the charts and statistics plus true-peak/loudness measurements of the lossy encodes.

### Presets

| Preset | Target loudness | Ceiling (dBTP) | Best for |
|---|---|---|---|
| My standard (default) | −11 LUFS | −0.2 | everyday loud master |
| Dense | −10 LUFS | −0.1 | a full, loud master |
| Streaming | −14 LUFS | −1.0 | Spotify / YouTube / Apple Music |
| Club | −8.5 LUFS | 0.0 | maximum loudness and punch |
| Dynamic | −16 LUFS | −1.0 | more breathing room and dynamics |

## Project structure

```
masterlab/
├── src/
│   ├── server.js          # Express API + static files
│   ├── jobs.js            # queue (one job at a time), stages, recovery after restart
│   ├── db.js              # node:sqlite schema and queries
│   ├── auth.js            # scrypt passwords, HttpOnly cookie sessions
│   ├── tags.js            # standard tags + cover art embedding into master files
│   ├── names.js           # repair of UTF-8 filenames read as Latin-1
│   └── audio/
│       ├── analyze.js     # ffprobe, ebur128/astats, FFT spectrum, stereo statistics
│       ├── fft.js         # radix-2 FFT
│       ├── params.js      # presets, auto/reference parameters, ffmpeg filters
│       └── render.js      # rendering, limiter, MP3, final measurements
├── public/                # index.html, styles.css, app.js (vanilla JS, no build step)
├── scripts/calibrate-target.mjs
└── data/                  # app.db, uploads/, refs/, masters/, covers/ (created automatically)
```

## API overview

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | sign up / log in / log out |
| GET | `/api/auth/me`, `/api/config`, `/api/health` | current user, presets and limits, status |
| GET | `/api/projects` | list the user's projects |
| POST | `/api/projects` | `multipart/form-data`: `file`, `reference` (optional), `title`, `preset`, `params` (optional JSON with first-render slider overrides for auto mode) |
| GET | `/api/projects/:id` | full project: analysis, reference, parameters, master, files |
| POST | `/api/projects/:id/render` | re-master with new parameters (JSON) |
| DELETE | `/api/projects/:id` | delete a project and its files |
| PUT | `/api/projects/:id/tags` | save standard tags (title, artist, album, year, genre, track, comment) and re-embed them into the master files |
| PUT / DELETE | `/api/projects/:id/cover` | upload (JPG/PNG/WebP, up to 8 MB) or remove cover art; both re-embed it into the master files |
| GET | `/api/projects/:id/audio/original` · `reference` · `native` · `master` · `master.mp3` · `master.wav` · `cover` | audio (and cover image) with Range support (`native` = master in the uploaded format); `?download=1` to download |

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | port |
| `HOST` | `0.0.0.0` | listen address (use `127.0.0.1` for local-only access) |
| `MASTERLAB_DATA` | `./data` | folder for the database and files |
| `MAX_UPLOAD_MB` | `300` | maximum file size |
| `FFMPEG_BIN` / `FFPROBE_BIN` | `ffmpeg` / `ffprobe` | path to the ffmpeg tools |
| `MASTERLAB_GUEST` | `1` | `0` requires login for all actions; otherwise guest mode is enabled |
| `MASTERLAB_SSO_SECRET` | — | Enables SSO mode: the host platform signs `x-ml-user-id` + `x-ml-user-email` (HMAC-SHA256 of `id\ne-mail`) in `x-ml-signature` and proxies requests; accounts are matched by email, guest mode is disabled |
| `MASTERLAB_EMBEDDED` | auto | When the UI runs inside an iframe (`window.self !== window.top`) it hides its landing/top bar, adopts the AI Music Battle palette (Dark Cinematic / Neon Arena) and opens the studio directly; use `?lang=bg|en` to hint the language. The studio HTML/API can be reverse-proxied under any path (all URLs are relative) |

## Limitations and roadmap ideas

- Processing is sequential (one job at a time) — a concurrent queue can be added for more users.
- No payments, credit limits or email verification.
- In-browser A/B uses the master's MP3 320; the WAV file is for download.
- Possible extensions: attach a reference to an existing project, waveform view, batch mastering, public share links, systemd unit and reverse proxy setup.
- Security: for public deployments put an HTTPS reverse proxy (nginx/Caddy) in front and rate-limit registrations.

## License

MIT
