import { EXTRA_I18N } from './i18n-extra.js';
// MasterLab — front-end (vanilla ES module, no build step)

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(4)) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

// ---------------------------------------------------------------- i18n
const I18N = {
  bg: {
    navFeatures: 'Възможности', navHow: 'Как работи', navStudio: 'Студио',
    login: 'Вход', register: 'Регистрация', logout: 'Изход',
    heroBadge: 'Мастеринг студио в браузъра',
    heroTitle1: 'Мастеринг на песните ти', heroTitle2: 'за минути, не за дни.',
    heroSub: 'Качи MP3 или WAV. MasterLab анализира честотите, силата и динамиката, прилага еквалайзер, компресия и лимитер и ти връща готов master във WAV 24-бит и MP3 320 kbps. Или посочи референтна песен и ще доближи звука до нея.',
    heroCta: 'Качи песен', heroCta2: 'Виж как работи',
    heroNote: 'MP3 · WAV · FLAC · M4A · OGG · AIFF — до 120 MB на файл',
    featuresTitle: 'Какво прави MasterLab',
    featuresSub: 'Всичко необходимо, за да звучи песента ти завършена — без скъп софтуер и без да чакаш.',
    f1t: 'Автоматичен мастеринг',
    f1d: 'Анализира честотния баланс, силата и динамиката на микса и прилага внимателен еквалайзер, компресия и лимитер.',
    f2t: 'Мач по референция',
    f2d: 'Качи референтна песен и MasterLab доближава тоналния баланс, силата, динамиката и стерео ширината до нейния звук.',
    f3t: 'Ръчен контрол и A/B',
    f3d: 'Настрой ниски, средни, високи, компресия, ширина и топлина. Слушай оригинала и мастера синхронно един до друг.',
    f4t: 'Готови за качване файлове',
    f4d: 'WAV 24-бит и MP3 320 kbps. Оригиналът остава непокътнат, а всеки проект пази историята на настройките.',
    howTitle: 'Как работи',
    s1t: 'Качи песента', s1d: 'MP3, WAV или FLAC. По желание добави референтна песен, чийто звук харесваш.',
    s2t: 'MasterLab анализира и мастерира', s2d: 'Измерва LUFS, true peak, LRA, честотните ленти и стереото, после пуска веригата: тон корекция, EQ, компресия, лимитер.',
    s3t: 'Слушай, настрой, свали', s3d: 'Сравни A/B, коригирай настройките и свали WAV 24-бит + MP3 320. Всичко е запазено в проекта ти.',
    studioSub: 'Качи песен или продължи с някой от проектите си.',
    guestMode: 'Гост режим',
    greeting: 'Здравей',
    newProject: 'Нов проект', titleLabel: 'Заглавие (по избор)', titlePh: 'Име на песента',
    dropMain: 'Пусни MP3 или WAV тук', dropMainSub: 'или кликни, за да избереш файл',
    dropRef: 'Референтна песен (по избор)', dropRefSub: 'MasterLab ще доближи звука до нея',
    presetLabel: 'Настройка', uploadBtn: 'Мастерирай', uploading: 'Качване',
    uploadNote: 'Приемаме MP3, WAV, FLAC, M4A, AAC, OGG, AIFF. Максимум {mb} MB.',
    projectsTitle: 'Проектите ми', refresh: 'Обнови',
    emptyProjects: 'Още няма проекти. Качи първата си песен!',
    back: '← Назад', delete: 'Изтрий',
    confirmDelete: 'Да изтрия ли „{title}“?',
    original: 'Оригинал', master: 'Мастер',
    abHint: 'Слушай двата варианта на една и съща позиция и превключвай с A / B по време на пускане.',
    toneTitle: 'Тонален баланс', legendSource: 'Оригинал', legendMaster: 'Мастер', legendTarget: 'Цел',
    chartTone: 'Тонален баланс', chartWave: 'Вълнова форма', chartLevel: 'Сила във времето',
    chartNoData: 'Няма данни за графиката — натисни „Мастерирай отново“.', chartNoMaster: 'Мастерът още не е готов.',
    peakShort: 'пик', clipShort: 'клипинг',
    qualityTitle: 'Клипинг и изкривявания', qClean: 'Чисто', qWarn: 'Внимание', qErr: 'Изкривяване',
    qSrcClip: 'Клипинг — оригинал', qMasterClip: 'Клипинг — мастер', qTruePeak: 'True Peak',
    qPlr: 'PLR (пик − сила)', qNone: 'няма', qFlatTop: 'плоски върхове', qRuns: 'серии',
    dlWav: 'Свали WAV 24-bit', dlMp3: 'Свали MP3 320', dlOrig: 'Свали оригинала',
    controlsTitle: 'Настройки на мастеринга',
    renderBtn: 'Мастерирай отново', rendering: 'Мастерира…', autoBtn: 'Авто настройки',
    footerNote: 'мастеринг на песни — локална платформа',
    name: 'Име (по избор)', email: 'Имейл', password: 'Парола',
    authNote: 'Данните ти остават на този сървър. Паролата е защитена с scrypt.',
    authLoginTitle: 'Вход в MasterLab', authRegisterTitle: 'Нов профил в MasterLab',
    authLoginSubmit: 'Влез', authRegisterSubmit: 'Регистрирай се',
    authNeedAccount: 'Още нямаш профил? Регистрирай се.', authHaveAccount: 'Имаш профил? Влез.',
    modeAuto: 'Авто', modeRef: 'По референция', refUsing: 'реф: {name}',
    st_queued: 'В опашката…', st_analyze: 'Анализ на песента…', st_prepare: 'Подготовка…',
    st_eq: 'Еквалайзер и компресия…', st_limit: 'Лимитер и сила…', st_mp3: 'Запис на MP3…',
    st_native: 'Запис във формата на качения файл…',
    lufsLimitNote: 'лимитерът стигна до предела',
    st_measure: 'Финален анализ…', st_done: 'Готово', st_error: 'Грешка', st_processing: 'Обработва се…',
    statLufs: 'Сила', statPeak: 'True Peak', statLra: 'Динамика (LRA)', statStereo: 'Стерео (S/M)', statFormat: 'Изходни файлове',
    inputShort: 'вход', targetShort: 'цел', ceilingShort: 'таван',
    mono: 'моно', stereo: 'стерео', monoSource: 'източникът е моно',
    p_targetLufs: 'Целева сила', p_ceiling: 'Таван на върховете',
    p_low: 'Ниски', p_mid: 'Средни', p_high: 'Високи',
    p_compress: 'Компресия', p_width: 'Стерео ширина', p_warmth: 'Топлина', p_highpass: 'Sub филтър',
    p_outSampleRate: 'Дискретизация на изхода',
    h_outSampleRate: 'Hi-Res не добавя детайл; по-ниските правят по-малки файлове.',
    rateSource: 'Като източника', rateLowGroup: 'По-ниски', rateStdGroup: 'Стандартни', rateHiGroup: 'По-високи (Hi-Res)', rateLower: 'ниска',
    dlNativePrefix: 'Свали',
    fmtWav: 'WAV 24-bit', fmtMp3: 'MP3 320', fmtFlac: 'FLAC 24-bit', fmtAiff: 'AIFF 24-bit',
    fmtWav16: 'WAV 16-bit', fmtWav32: 'WAV 32-bit float', fmtFlac16: 'FLAC 16-bit', fmtAiff16: 'AIFF 16-bit',
    fmtM4a: 'M4A (AAC)', fmtOgg: 'OGG Vorbis', fmtOpus: 'Opus',
    h_targetLufs: '−14 стрийминг · −10 плътен · −8 клуб',
    h_ceiling: '−1 пази от изкривяване · 0 = макс. сила',
    h_low: 'Около 100 Hz: повече тяга или по-чист микс',
    h_mid: 'Около 1 kHz: присъствие или по-назад',
    h_high: 'Около 10 kHz: въздух и блясък',
    h_compress: 'По-плътно и равно, по-малко динамика',
    h_width: 'Над 100% разширява стереото',
    h_warmth: 'Омекотява върховете, добавя хармоници',
    h_highpass: 'Реже ниските под честотата · 0 = изкл.',
    widthMonoHint: 'Моно източник — ширината не важи',
    off: 'Изкл.',
    unitDb: 'dB', unitPct: '%', unitHz: 'Hz',
    err_invalid_email: 'Невалиден имейл адрес.', err_weak_password: 'Паролата трябва да е поне 6 знака.',
    err_email_taken: 'Вече има профил с този имейл.', err_invalid_credentials: 'Грешен имейл или парола.',
    err_unauthorized: 'Влез в профила си, за да продължиш.', err_not_found: 'Проектът не е намерен.',
    err_busy: 'В момента се обработва — изчакай малко.', err_file_too_large: 'Файлът е по-голям от {mb} MB.',
    err_bad_type: 'Неподдържан формат на файла.', err_bad_audio: 'Файлът не можа да бъде прочетен като аудио.',
    err_bad_duration: 'Песента трябва да е между 1 секунда и 30 минути.', err_bad_reference: 'Референтният файл не можа да бъде прочетен.',
    err_not_ready: 'Още не е готово.', err_upload: 'Качването не успя.', err_server: 'Сървърна грешка. Опитай пак.',
    err_bad_cover: 'Неподдържан формат на снимката (JPG, PNG или WebP).', err_cover_too_large: 'Снимката е по-голяма от 8 MB.',
    metaTitle: 'Метаданни', metaHint: 'Таговете се записват във файловете за сваляне (MP3, FLAC, M4A, WAV).',
    tagTitle: 'Заглавие', tagArtist: 'Изпълнител', tagAlbum: 'Албум', tagYear: 'Година', tagGenre: 'Жанр',
    tagTrack: 'Номер', tagComment: 'Коментар', tagCover: 'Обложка',
    coverPick: 'Избери снимка', coverRemove: 'Махни', saveTags: 'Запази таговете', tagsSaving: 'Записване…',
    tagsSaved: 'Таговете са записани във файловете.', metaFormats: 'Обложката се вгражда в MP3, FLAC и M4A.',
    err_network: 'Няма връзка със сървъра.', err_file_missing: 'Файлът липсва на сървъра.', err_bad_upload: 'Нещо не е наред с качването.',
    msg_uploaded: 'Качено! Мастерирането започна…', msg_deleted: 'Проектът е изтрит.', msg_auto: 'Заредени са авто настройките. Натисни „Мастерирай отново“.',
    msg_loginFirst: 'Влез или се регистрирай, за да качваш песни.', msg_renderQueued: 'Мастерирането започна…',
    uploadingLabel: 'Качване на песента', uploadWait: 'Изчакване на сървъра…',
    downloading: 'Сваляне', downloadReady: 'Готово', downloadFailed: 'Свалянето не успя — пробвай пак.',
    msg_welcome: 'Добре дошъл в MasterLab!', msg_loggedOut: 'Излезе от профила си.',
    preset_standard: 'Моят стандарт', preset_loud: 'Плътен', preset_streaming: 'Стрийминг', preset_club: 'Клуб', preset_dynamic: 'Динамичен',
    presetHint_streaming: 'Стандарт за Spotify/YouTube', presetHint_club: 'Максимално силно и агресивно', presetHint_dynamic: 'Повече дъх и динамика',
    quotaInfo: 'Днес: {used} от {limit} мастеринга', quotaExhausted: 'Дневният лимит е изчерпан — опитай отново утре.',
    err_daily_limit: 'Дневният лимит за мастериране е изчерпан — опитай отново утре.',
  },
  en: {
    navFeatures: 'Features', navHow: 'How it works', navStudio: 'Studio',
    login: 'Log in', register: 'Sign up', logout: 'Log out',
    heroBadge: 'Mastering studio in your browser',
    heroTitle1: 'Master your songs', heroTitle2: 'in minutes, not days.',
    heroSub: 'Upload an MP3 or WAV. MasterLab analyses the tone, loudness and dynamics, applies EQ, compression and limiting, and gives you a finished master in 24-bit WAV and 320 kbps MP3. Or pick a reference track and it will move the sound toward it.',
    heroCta: 'Upload a song', heroCta2: 'See how it works',
    heroNote: 'MP3 · WAV · FLAC · M4A · OGG · AIFF — up to 120 MB per file',
    featuresTitle: 'What MasterLab does',
    featuresSub: 'Everything you need to make your song sound finished — without expensive software or waiting.',
    f1t: 'Automatic mastering',
    f1d: 'Analyses the tonal balance, loudness and dynamics of your mix and applies careful EQ, compression and limiting.',
    f2t: 'Reference matching',
    f2d: 'Upload a reference song and MasterLab moves the tonal balance, loudness, dynamics and stereo width toward its sound.',
    f3t: 'Manual control & A/B',
    f3d: 'Adjust lows, mids, highs, compression, width and warmth. Hear the original and the master in sync, side by side.',
    f4t: 'Ready-to-publish files',
    f4d: '24-bit WAV and 320 kbps MP3. The original stays untouched and every project keeps its settings.',
    howTitle: 'How it works',
    s1t: 'Upload the song', s1d: 'MP3, WAV or FLAC. Optionally add a reference track whose sound you like.',
    s2t: 'MasterLab analyses and masters', s2d: 'It measures LUFS, true peak, LRA, frequency bands and stereo, then runs the chain: tone matching, EQ, compression, limiter.',
    s3t: 'Listen, tweak, download', s3d: 'Compare A/B, adjust the controls and download 24-bit WAV + MP3 320. Everything is saved in your project.',
    studioSub: 'Upload a song or continue with one of your projects.',
    guestMode: 'Guest mode',
    greeting: 'Hello',
    newProject: 'New project', titleLabel: 'Title (optional)', titlePh: 'Song name',
    dropMain: 'Drop MP3 or WAV here', dropMainSub: 'or click to choose a file',
    dropRef: 'Reference song (optional)', dropRefSub: 'MasterLab will move the sound toward it',
    presetLabel: 'Preset', uploadBtn: 'Master it', uploading: 'Uploading',
    uploadNote: 'Accepts MP3, WAV, FLAC, M4A, AAC, OGG, AIFF. Up to {mb} MB.',
    projectsTitle: 'My projects', refresh: 'Refresh',
    emptyProjects: 'No projects yet. Upload your first song!',
    back: '← Back', delete: 'Delete',
    confirmDelete: 'Delete “{title}”?',
    original: 'Original', master: 'Master',
    abHint: 'Hear both versions from the same position and switch A / B while playing.',
    toneTitle: 'Tonal balance', legendSource: 'Original', legendMaster: 'Master', legendTarget: 'Target',
    chartTone: 'Tone balance', chartWave: 'Waveform', chartLevel: 'Loudness over time',
    chartNoData: 'No chart data yet — press “Master again”.', chartNoMaster: 'Master is not ready yet.',
    peakShort: 'peak', clipShort: 'clipping',
    qualityTitle: 'Clipping and distortion', qClean: 'Clean', qWarn: 'Watch', qErr: 'Distortion',
    qSrcClip: 'Clipping — original', qMasterClip: 'Clipping — master', qTruePeak: 'True Peak',
    qPlr: 'PLR (peak − loudness)', qNone: 'none', qFlatTop: 'flat tops', qRuns: 'runs',
    dlWav: 'Download WAV 24-bit', dlMp3: 'Download MP3 320', dlOrig: 'Download original',
    controlsTitle: 'Mastering controls',
    renderBtn: 'Master again', rendering: 'Mastering…', autoBtn: 'Auto settings',
    footerNote: 'song mastering — local platform',
    name: 'Name (optional)', email: 'Email', password: 'Password',
    authNote: 'Your data stays on this server. The password is protected with scrypt.',
    authLoginTitle: 'Log in to MasterLab', authRegisterTitle: 'Create a MasterLab account',
    authLoginSubmit: 'Log in', authRegisterSubmit: 'Sign up',
    authNeedAccount: 'No account yet? Sign up.', authHaveAccount: 'Have an account? Log in.',
    modeAuto: 'Auto', modeRef: 'Reference', refUsing: 'ref: {name}',
    st_queued: 'Queued…', st_analyze: 'Analysing the song…', st_prepare: 'Preparing…',
    st_eq: 'EQ and compression…', st_limit: 'Limiter and loudness…', st_mp3: 'Encoding MP3…',
    st_native: 'Encoding in the uploaded format…',
    lufsLimitNote: 'limiter at its limit',
    st_measure: 'Final analysis…', st_done: 'Done', st_error: 'Error', st_processing: 'Processing…',
    statLufs: 'Loudness', statPeak: 'True Peak', statLra: 'Dynamics (LRA)', statStereo: 'Stereo (S/M)', statFormat: 'Output files',
    inputShort: 'in', targetShort: 'target', ceilingShort: 'ceiling',
    mono: 'mono', stereo: 'stereo', monoSource: 'source is mono',
    p_targetLufs: 'Target loudness', p_ceiling: 'True peak ceiling',
    p_low: 'Lows', p_mid: 'Mids', p_high: 'Highs',
    p_compress: 'Compression', p_width: 'Stereo width', p_warmth: 'Warmth', p_highpass: 'Sub filter',
    p_outSampleRate: 'Output sample rate',
    h_outSampleRate: 'Hi-Res adds no detail; lower rates make smaller files.',
    rateSource: 'Same as source', rateLowGroup: 'Lower', rateStdGroup: 'Standard', rateHiGroup: 'Higher (Hi-Res)', rateLower: 'low',
    dlNativePrefix: 'Download',
    fmtWav: 'WAV 24-bit', fmtMp3: 'MP3 320', fmtFlac: 'FLAC 24-bit', fmtAiff: 'AIFF 24-bit',
    fmtWav16: 'WAV 16-bit', fmtWav32: 'WAV 32-bit float', fmtFlac16: 'FLAC 16-bit', fmtAiff16: 'AIFF 16-bit',
    fmtM4a: 'M4A (AAC)', fmtOgg: 'OGG Vorbis', fmtOpus: 'Opus',
    h_targetLufs: '−14 streaming · −10 dense · −8 club',
    h_ceiling: '−1 guards against clipping · 0 = max loudness',
    h_low: 'Around 100 Hz: more weight or a cleaner mix',
    h_mid: 'Around 1 kHz: presence or pulled back',
    h_high: 'Around 10 kHz: air and shine',
    h_compress: 'Denser and more even, less dynamics',
    h_width: 'Above 100% widens the stereo image',
    h_warmth: 'Rounds peaks, adds harmonics',
    h_highpass: 'Cuts lows below the frequency · 0 = off',
    widthMonoHint: 'Mono source — width not applied',
    off: 'Off',
    unitDb: 'dB', unitPct: '%', unitHz: 'Hz',
    err_invalid_email: 'Invalid email address.', err_weak_password: 'Password must be at least 6 characters.',
    err_email_taken: 'An account with this email already exists.', err_invalid_credentials: 'Wrong email or password.',
    err_unauthorized: 'Please log in to continue.', err_not_found: 'Project not found.',
    err_busy: 'Currently processing — please wait a moment.', err_file_too_large: 'The file is larger than {mb} MB.',
    err_bad_type: 'Unsupported file format.', err_bad_audio: 'The file could not be read as audio.',
    err_bad_duration: 'The song must be between 1 second and 30 minutes.', err_bad_reference: 'The reference file could not be read.',
    err_not_ready: 'Not ready yet.', err_upload: 'Upload failed.', err_server: 'Server error. Please try again.',
    err_bad_cover: 'Unsupported image format (JPG, PNG or WebP).', err_cover_too_large: 'The image is larger than 8 MB.',
    metaTitle: 'Metadata', metaHint: 'Tags are written into the downloaded files (MP3, FLAC, M4A, WAV).',
    tagTitle: 'Title', tagArtist: 'Artist', tagAlbum: 'Album', tagYear: 'Year', tagGenre: 'Genre',
    tagTrack: 'Track', tagComment: 'Comment', tagCover: 'Cover',
    coverPick: 'Choose image', coverRemove: 'Remove', saveTags: 'Save tags', tagsSaving: 'Saving…',
    tagsSaved: 'Tags saved into the files.', metaFormats: 'Cover art is embedded in MP3, FLAC and M4A.',
    err_network: 'Cannot reach the server.', err_file_missing: 'The file is missing on the server.', err_bad_upload: 'Something is wrong with the upload.',
    msg_uploaded: 'Uploaded! Mastering has started…', msg_deleted: 'Project deleted.', msg_auto: 'Auto settings loaded. Press “Master again”.',
    msg_loginFirst: 'Log in or sign up to upload songs.', msg_renderQueued: 'Mastering has started…',
    uploadingLabel: 'Uploading the song', uploadWait: 'Waiting for the server…',
    downloading: 'Downloading', downloadReady: 'Done', downloadFailed: 'Download failed — please try again.',
    msg_welcome: 'Welcome to MasterLab!', msg_loggedOut: 'You have logged out.',
    preset_standard: 'My standard', preset_loud: 'Dense', preset_streaming: 'Streaming', preset_club: 'Club', preset_dynamic: 'Dynamic',
    presetHint_streaming: 'Spotify/YouTube standard', presetHint_club: 'Maximum loudness and punch', presetHint_dynamic: 'More breathing room and dynamics',
    quotaInfo: 'Today: {used} of {limit} masterings', quotaExhausted: 'Daily limit reached — try again tomorrow.',
    err_daily_limit: 'Daily mastering limit reached — try again tomorrow.',
  },
};

// Extra UI languages (hr, sl, sr, de, fr, es, pt, it, pl, sv, ru, uk) are merged in.
for (const [code, dict] of Object.entries(EXTRA_I18N)) I18N[code] = dict;
const SUPPORTED_LANGS = ['bg', 'en', ...Object.keys(EXTRA_I18N)];

// True when the UI is embedded in the AI Music Battle site (iframe); switches the
// chart palette to the host site's colours.
let EMBEDDED = false;

const state = {
  lang: (() => { try { const v = localStorage.getItem('ml_lang'); return SUPPORTED_LANGS.includes(v) ? v : 'bg'; } catch { return 'bg'; } })(),
  user: null,
  config: { presets: [], maxUploadMb: 120, formats: [] },
  projects: [],
  upload: { file: null, ref: null, uploading: false },
  authMode: 'login',
  editor: {
    project: null,
    params: null,
    ab: 'orig',
    pollTimer: null,
    rafId: 0,
    autoSwitched: false,
    slidersBuilt: false,
    version: 0,
    origUrl: '',
    masterUrl: '',
    // mastering progress bar
    pct: 0,
    creepTimer: null,
    creeping: false,
    creepStage: null,
    wasBusy: false,
    hideStatusTimer: null,
    // downloads
    downloading: null,
    downloadHideTimer: null,
    // chart tab: 'wave' | 'tone' | 'level' (waveform is shown by default)
    chartTab: 'wave',
    // geometry of the time-based chart currently drawn (for the playhead cursor)
    chartGeom: null,
    // metadata editor
    metaProjectId: null,
    pendingCover: null,
    coverObjectUrl: null,
    removeCover: false,
    savingTags: false,
  },
};

// Progress bar ranges per worker stage: [start %, end %]. The bar creeps inside
// the current range while a stage is running and snaps forward on stage change.
const STAGE_RANGE = {
  queued: [2, 5],
  analyze: [5, 24],
  prepare: [5, 12],
  eq: [24, 52],
  limit: [52, 80],
  mp3: [80, 87],
  native: [87, 93],
  measure: [93, 99],
  done: [100, 100],
};

function t(key, vars) {
  let s = I18N[state.lang]?.[key] ?? I18N.en?.[key] ?? I18N.bg?.[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

function presetName(p) { return I18N[state.lang]?.[`preset_${p.id}`] ?? (state.lang === 'bg' ? p.nameBg : p.nameEn); }
function presetHint(p) { return I18N[state.lang]?.[`presetHint_${p.id}`] ?? (state.lang === 'bg' ? p.hintBg : p.hintEn); }

function fmtDur(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function fmtBytes(b) {
  if (!b) return '';
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(b / 1024))} KB`;
}
function fmtSr(sr) {
  const n = Number(sr);
  if (!Number.isFinite(n) || n <= 0) return '';
  return `${Number((n / 1000).toFixed(2))} kHz`;
}
const FMT_LABELS = {
  '.wav': 'fmtWav', '.mp3': 'fmtMp3', '.flac': 'fmtFlac', '.aiff': 'fmtAiff',
  '.m4a': 'fmtM4a', '.ogg': 'fmtOgg', '.opus': 'fmtOpus',
};
const FMT_SHORT = {
  '.wav': 'WAV', '.mp3': 'MP3', '.flac': 'FLAC', '.aiff': 'AIFF', '.m4a': 'M4A', '.ogg': 'OGG', '.opus': 'OPUS',
};
const AUDIO_MIME = {
  wav: 'audio/wav', mp3: 'audio/mpeg', flac: 'audio/flac', aiff: 'audio/aiff',
  m4a: 'audio/mp4', ogg: 'audio/ogg', opus: 'audio/ogg',
};
function fmtDate(iso) {
  try {
    return new Intl.DateTimeFormat(state.lang === 'bg' ? 'bg-BG' : 'en-GB', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    }).format(new Date(iso));
  } catch { return ''; }
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function errText(code, fallback) {
  const key = `err_${code}`;
  const msg = I18N[state.lang]?.[key] ?? I18N.bg[key];
  return msg ? t(key, { mb: state.config.maxUploadMb, limit: state.config.quota?.limit ?? 9 }) : (fallback || code || t('err_server'));
}

// ---------------------------------------------------------------- toast
let toastTimer = 0;
function toast(message, kind = 'ok') {
  const node = $('#toast');
  node.textContent = message;
  node.className = `toast${kind === 'err' ? ' err' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.add('hidden'), 3800);
}

// ---------------------------------------------------------------- api
async function api(path, opts = {}) {
  const init = { ...opts, headers: { ...(opts.headers || {}) } };
  if (init.body && !(init.body instanceof FormData)) {
    init.headers['Content-Type'] = 'application/json';
    if (typeof init.body !== 'string') init.body = JSON.stringify(init.body);
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    const e = new Error('network'); e.code = 'network'; throw e;
  }
  let data = null;
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok) {
    const e = new Error(data?.error || 'server_error');
    e.code = data?.error || 'server_error';
    e.status = res.status;
    if (res.status === 401 && state.user && !path.startsWith('api/auth/')) {
      onSessionExpired();
    }
    throw e;
  }
  return data;
}

function onSessionExpired() {
  setUser(null);
  showLanding();
  openAuth('login');
}

// ---------------------------------------------------------------- language
function applyI18n() {
  document.documentElement.lang = state.lang;
  document.title = state.lang === 'bg' ? 'MasterLab — мастеринг на песни онлайн' : 'MasterLab — online song mastering';
  const desc = $('meta[name="description"]');
  if (desc) {
    desc.setAttribute('content', state.lang === 'bg'
      ? 'MasterLab — платформа за автоматичен мастеринг на MP3 и WAV песни: анализ, еквалайзер, компресия, лимитер, мач по референция и A/B сравнение.'
      : 'MasterLab — automatic mastering for MP3 and WAV songs: analysis, EQ, compression, limiter, reference matching and A/B comparison.');
  }
  for (const node of $$('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of $$('[data-i18n-ph]')) node.setAttribute('placeholder', t(node.dataset.i18nPh));
  const note = $('[data-i18n="uploadNote"]');
  if (note) note.textContent = t('uploadNote', { mb: state.config.maxUploadMb });
  $('#langBtn').textContent = state.lang === 'bg' ? 'EN' : 'BG';
  buildPresetSelect();
  renderQuota();
  updateStudioGreeting();
  if (state.editor.project) {
    renderPresetChips();
    syncSliders();
    refreshEditor();
  }
  renderProjects();
}

function toggleLang() {
  state.lang = state.lang === 'en' ? 'bg' : 'en';
  localStorage.setItem('ml_lang', state.lang);
  applyI18n();
}

// ---------------------------------------------------------------- auth UI
function setUser(user) {
  state.user = user;
  const logged = !!user;
  $('#loginBtn').classList.toggle('hidden', logged);
  $('#registerBtn').classList.toggle('hidden', logged);
  $('#userBox').classList.toggle('hidden', !logged);
  if (logged) {
    $('#userEmail').textContent = user.name ? `${user.name} · ${user.email}` : user.email;
    $('#userEmail').title = user.email;
  }
  updateStudioGreeting();
}

function updateStudioGreeting() {
  const g = $('#studioGreeting');
  if (!g) return;
  if (!state.user) { g.textContent = t('guestMode'); return; }
  const who = state.user.name || state.user.email.split('@')[0];
  g.textContent = `${t('greeting')}, ${who}`;
}

function openAuth(mode = 'login') {
  state.authMode = mode === 'register' ? 'register' : 'login';
  const isReg = state.authMode === 'register';
  $('#tabLogin').classList.toggle('active', !isReg);
  $('#tabRegister').classList.toggle('active', isReg);
  $('#authTitle').textContent = isReg ? t('authRegisterTitle') : t('authLoginTitle');
  $('#authSubmit').textContent = isReg ? t('authRegisterSubmit') : t('authLoginSubmit');
  $('#authNameField').style.display = isReg ? '' : 'none';
  $('#authPassword').setAttribute('autocomplete', isReg ? 'new-password' : 'current-password');
  $('#authError').classList.add('hidden');
  $('#authForm').reset();
  $('#authModal').classList.remove('hidden');
  setTimeout(() => $('#authEmail').focus(), 30);
}
function closeAuth() { $('#authModal').classList.add('hidden'); }

async function onAuthSubmit(ev) {
  ev.preventDefault();
  const mode = state.authMode;
  const email = $('#authEmail').value.trim();
  const password = $('#authPassword').value;
  const name = $('#authName').value.trim();
  const errBox = $('#authError');
  const showErr = (code) => { errBox.textContent = errText(code); errBox.classList.remove('hidden'); };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return showErr('invalid_email');
  if (password.length < 6) return showErr('weak_password');
  const btn = $('#authSubmit');
  btn.disabled = true;
  try {
    const data = await api(`api/auth/${mode}`, { method: 'POST', body: { email, password, name } });
    setUser(data.user);
    closeAuth();
    showStudio(false);
    await loadProjects();
    if (mode === 'register') toast(t('msg_welcome'));
  } catch (e) {
    showErr(e.code || 'server_error');
  } finally {
    btn.disabled = false;
  }
}

async function logout() {
  try { await api('api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
  closeEditor(true);
  setUser(null);
  state.projects = [];
  renderProjects();
  showLanding();
  toast(t('msg_loggedOut'));
}

// ---------------------------------------------------------------- navigation
function showLanding() {
  $('#landing').classList.remove('hidden');
  $('#studio').classList.add('hidden');
}

function showStudio(scroll = true) {
  $('#landing').classList.add('hidden');
  $('#studio').classList.remove('hidden');
  updateStudioGreeting();
  loadProjects();
  if (scroll) $('#studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function goSection(id) {
  showLanding();
  const node = document.getElementById(id);
  if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------------------------------------------------------------- presets / config
function buildPresetSelect() {
  const sel = $('#upPreset');
  if (!sel) return;
  const remembered = loadLastParams()?.preset;
  const prev = sel.value || (state.config.presets.some((p) => p.id === remembered) ? remembered : '');
  sel.textContent = '';
  for (const p of state.config.presets) {
    sel.append(el('option', { value: p.id, text: `${presetName(p)} — ${presetHint(p)}` }));
  }
  sel.value = state.config.presets.some((p) => p.id === prev) ? prev : (state.config.presets[0]?.id || 'standard');
}

async function loadConfig() {
  try {
    const cfg = await api('api/config');
    state.config = { ...state.config, ...cfg };
    buildPresetSelect();
    renderQuota();
    updateUploadBtn();
    const note = $('[data-i18n="uploadNote"]');
    if (note) note.textContent = t('uploadNote', { mb: state.config.maxUploadMb });
  } catch { /* defaults remain */ }
}

// ---------------------------------------------------------------- upload
function fileExt(name) {
  const i = String(name).lastIndexOf('.');
  return i >= 0 ? String(name).slice(i).toLowerCase() : '';
}

function validateAudioFile(file, isRef = false) {
  const formats = state.config.formats?.length ? state.config.formats : ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.aif', '.aiff'];
  if (!formats.includes(fileExt(file.name))) { toast(t('err_bad_type'), 'err'); return false; }
  if (file.size > state.config.maxUploadMb * 1024 * 1024) {
    toast(t('err_file_too_large', { mb: state.config.maxUploadMb }), 'err'); return false;
  }
  if (isRef && file.size === 0) { toast(t('err_bad_reference'), 'err'); return false; }
  return true;
}

function setMainFile(file) {
  if (file && !validateAudioFile(file)) return;
  state.upload.file = file || null;
  const chosen = $('#fileChosen');
  chosen.classList.toggle('hidden', !file);
  if (file) $('#fileChosenName').textContent = file.name;
  $('#dropMain').classList.toggle('has-file', !!file);
  $('#fileInput').value = '';
  if (file && !$('#upTitle').value.trim()) {
    const base = file.name.replace(/\.[^.]+$/, '');
    $('#upTitle').value = base.slice(0, 120);
  }
  updateUploadBtn();
}

function setRefFile(file) {
  if (file && !validateAudioFile(file, true)) return;
  state.upload.ref = file || null;
  const chosen = $('#refChosen');
  chosen.classList.toggle('hidden', !file);
  if (file) $('#refChosenName').textContent = file.name;
  $('#refInput').value = '';
  $('#upPresetField').classList.toggle('hidden', !!file);
  updateUploadBtn();
}

function quotaExhausted() {
  const q = state.config.quota;
  return !!q && q.remaining <= 0;
}

function renderQuota() {
  const box = $('#quotaInfo');
  if (!box) return;
  const q = state.config.quota;
  if (!q) { box.classList.add('hidden'); box.textContent = ''; return; }
  box.classList.remove('hidden');
  box.classList.toggle('warn', q.remaining <= 0);
  box.textContent = q.remaining <= 0 ? t('quotaExhausted') : t('quotaInfo', { used: q.used, limit: q.limit });
}

function updateUploadBtn() {
  const btn = $('#uploadBtn');
  btn.disabled = !state.upload.file || state.upload.uploading || quotaExhausted();
  if (state.upload.uploading) btn.textContent = `${t('uploading')}…`;
  else btn.textContent = t('uploadBtn');
}

function wireDropzone(zoneSel, inputSel, onFile, clearSel) {
  const zone = $(zoneSel);
  const input = $(inputSel);
  zone.addEventListener('click', (e) => {
    if (e.target.closest('.chip-x')) return;
    input.click();
  });
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });
  input.addEventListener('change', () => { if (input.files?.[0]) onFile(input.files[0]); });
  for (const ev of ['dragenter', 'dragover']) {
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('dragover'); });
  }
  for (const ev of ['dragleave', 'dragend']) {
    zone.addEventListener(ev, () => zone.classList.remove('dragover'));
  }
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const f = e.dataTransfer?.files?.[0];
    if (f) onFile(f);
  });
  $(clearSel).addEventListener('click', (e) => { e.stopPropagation(); onFile(null); });
}

function uploadProject() {
  if (quotaExhausted()) { toast(t('quotaExhausted'), 'err'); return; }
  if (!state.upload.file || state.upload.uploading) return;
  const fd = new FormData();
  fd.append('title', $('#upTitle').value.trim());
  const formPreset = $('#upPreset').value || 'standard';
  const last = !state.upload.ref ? loadLastParams() : null;
  if (last) {
    // Remembered settings for auto mode. If another preset was picked in the form,
    // the preset's loudness/ceiling win and only the other controls are remembered.
    const presetKnown = state.config.presets.some((p) => p.id === last.preset);
    const samePreset = !presetKnown || last.preset === formPreset;
    const remembered = samePreset ? last : (() => { const c = { ...last }; delete c.targetLufs; delete c.ceiling; return c; })();
    fd.append('preset', presetKnown ? (samePreset ? last.preset : formPreset) : formPreset);
    fd.append('params', JSON.stringify(remembered));
  } else {
    fd.append('preset', formPreset);
  }
  fd.append('file', state.upload.file, state.upload.file.name);
  if (state.upload.ref) fd.append('reference', state.upload.ref, state.upload.ref.name);

  state.upload.uploading = true;
  updateUploadBtn();
  const prog = $('#uploadProgress');
  const bar = $('#uploadProgressBar');
  const label = $('#uploadProgressLabel');
  const pctEl = $('#uploadProgressPct');
  const setUploadPct = (pct, text) => {
    bar.style.width = `${pct}%`;
    pctEl.textContent = `${pct}%`;
    prog.setAttribute('aria-valuenow', String(pct));
    if (text) label.textContent = text;
  };
  prog.classList.remove('hidden', 'done');
  setUploadPct(0, `${t('uploadingLabel')} — ${state.upload.file.name}`);

  const xhr = new XMLHttpRequest();
  xhr.open('POST', 'api/projects');
  xhr.withCredentials = true;
  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable) {
      const pct = Math.min(100, Math.round((e.loaded / e.total) * 100));
      setUploadPct(pct);
      $('#uploadBtn').textContent = `${t('uploading')}… ${pct}%`;
    }
  };
  xhr.upload.onload = () => {
    setUploadPct(100, t('uploadWait'));
    $('#uploadBtn').textContent = t('uploadWait');
  };
  const finish = () => {
    state.upload.uploading = false;
    prog.classList.add('hidden');
    bar.style.width = '0%';
    pctEl.textContent = '0%';
    updateUploadBtn();
  };
  xhr.onerror = () => { finish(); toast(t('err_upload'), 'err'); };
  xhr.onload = () => {
    let data = null;
    try { data = JSON.parse(xhr.responseText); } catch { /* ignore */ }
    finish();
    if (xhr.status >= 200 && xhr.status < 300 && data?.project) {
      // reset form
      setMainFile(null);
      setRefFile(null);
      $('#upTitle').value = '';
      loadConfig();
      toast(t('msg_uploaded'));
      loadProjects();
      openEditorById(data.project.id);
    } else {
      const code = data?.error || (xhr.status === 413 ? 'file_too_large' : 'upload');
      toast(errText(code), 'err');
      if (xhr.status === 401) onSessionExpired();
    }
  };
  xhr.send(fd);
}

// ---------------------------------------------------------------- projects list
async function loadProjects() {
  try {
    const data = await api('api/projects');
    state.projects = data.projects || [];
    renderProjects();
  } catch (e) {
    if (e.status !== 401) toast(errText(e.code), 'err');
  }
}

function statusLabel(p) {
  if (p.status === 'done') return t('st_done');
  if (p.status === 'error') return t('st_error');
  return t(`st_${p.stage}`) || t('st_processing');
}

function renderProjects() {
  const list = $('#projectsList');
  if (!list) return;
  list.textContent = '';
  if (!state.projects.length) {
    list.append(el('div', { class: 'empty', text: t('emptyProjects') }));
    return;
  }
  for (const p of state.projects) {
    const isActive = state.editor.project?.id === p.id;
    const sub = el('div', { class: 'project-sub' });
    sub.append(el('span', { text: `${fmtDur(p.duration)} · ${fmtDate(p.createdAt)}` }));
    sub.append(el('span', { class: `badge ${p.mode === 'reference' ? 'ref' : ''}`, text: p.mode === 'reference' ? t('modeRef') : t('modeAuto') }));
    if (p.status === 'done') {
      sub.append(el('span', { class: 'badge ok', text: p.lufs !== null ? `${p.lufs.toFixed(1)} LUFS` : t('st_done') }));
    } else if (p.status === 'error') {
      sub.append(el('span', { class: 'badge err', text: t('st_error') }));
    } else {
      sub.append(el('span', { class: 'badge warn', text: statusLabel(p) }));
    }
    const del = el('button', {
      class: 'ghost danger small', type: 'button', title: t('delete'), 'aria-label': t('delete'), text: '✕',
      onclick: (e) => { e.stopPropagation(); deleteProject(p); },
    });
    const item = el('div',
      { class: `project-item${isActive ? ' active' : ''}`, role: 'button', tabindex: '0',
        onclick: () => openEditorById(p.id),
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEditorById(p.id); } } },
      el('div', { class: 'project-main' },
        el('div', { class: 'project-title', text: p.title || p.originalName }),
        sub,
      ),
      el('div', { class: 'project-side' }, del),
    );
    list.append(item);
  }
}

async function deleteProject(p) {
  if (!window.confirm(t('confirmDelete', { title: p.title || p.originalName }))) return;
  try {
    await api(`api/projects/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
    toast(t('msg_deleted'));
    if (state.editor.project?.id === p.id) closeEditor(true);
    await loadProjects();
  } catch (e) {
    toast(errText(e.code), 'err');
  }
}

// ---------------------------------------------------------------- editor
const audio = { orig: null, master: null };

function busyStatus(p) { return p && (p.status === 'queued' || p.status === 'processing'); }
function canMaster() { return !!state.editor.project?.files; }

function stopPolling() {
  if (state.editor.pollTimer) { clearTimeout(state.editor.pollTimer); state.editor.pollTimer = null; }
}

function startPolling() {
  stopPolling();
  const id = state.editor.project?.id;
  if (!id) return;
  const tick = async () => {
    if (state.editor.project?.id !== id) return;
    try {
      const data = await api(`api/projects/${encodeURIComponent(id)}`);
      if (state.editor.project?.id !== id) return;
      const wasBusy = busyStatus(state.editor.project);
      state.editor.project = data.project;
      const p = data.project;
      if (busyStatus(p)) {
        state.editor.pollTimer = setTimeout(tick, 700);
        // live stage + progress bar update
        renderStatus(p, true);
      } else {
        state.editor.pollTimer = null;
        // take server-side params as the working copy and refresh
        if (p.params) state.editor.params = JSON.parse(JSON.stringify(p.params));
        if (wasBusy && p.status === 'done' && !state.editor.autoSwitched) {
          state.editor.autoSwitched = true;
          state.editor.ab = 'master';
        }
        refreshEditor();
        loadProjects();
      }
    } catch (e) {
      if (e.status === 404) { closeEditor(true); loadProjects(); return; }
      state.editor.pollTimer = setTimeout(tick, 2000);
    }
  };
  state.editor.pollTimer = setTimeout(tick, 350);
}

async function openEditorById(id) {
  stopPolling();
  try {
    const data = await api(`api/projects/${encodeURIComponent(id)}`);
    openEditor(data.project);
  } catch (e) {
    toast(errText(e.code), 'err');
    loadProjects();
  }
}

const DEFAULT_PARAMS = {
  targetLufs: -11, ceiling: -0.2, low: 0, mid: 0, high: 0, compress: 20,
  width: 100, warmth: 0, highpass: 25, outSampleRate: 'source', curve: [],
};

// Remembers the settings used for the last render in this browser and applies them
// to new auto-mode uploads (the tonal curve still comes from each song's analysis).
const LAST_PARAMS_KEY = 'ml_last_params';

function loadLastParams() {
  try {
    const o = JSON.parse(localStorage.getItem(LAST_PARAMS_KEY) || 'null');
    if (!o || typeof o !== 'object') return null;
    const out = {};
    for (const def of PARAM_DEFS) {
      const v = Number(o[def.key]);
      if (Number.isFinite(v)) out[def.key] = clamp(v, def.min, def.max);
    }
    if (typeof o.preset === 'string') out.preset = o.preset;
    if (typeof o.outSampleRate === 'string' && RATE_OPTIONS.some((r) => r.value === o.outSampleRate)) {
      out.outSampleRate = o.outSampleRate;
    }
    return Object.keys(out).length ? out : null;
  } catch { return null; }
}

function saveLastParams(params) {
  try {
    const out = {};
    for (const def of PARAM_DEFS) if (params[def.key] !== undefined) out[def.key] = params[def.key];
    if (params.preset) out.preset = params.preset;
    out.outSampleRate = params.outSampleRate || 'source';
    localStorage.setItem(LAST_PARAMS_KEY, JSON.stringify(out));
  } catch { /* ignore storage errors */ }
}

function resetProgressUI() {
  const ed = state.editor;
  stopCreep();
  if (ed.hideStatusTimer) { clearTimeout(ed.hideStatusTimer); ed.hideStatusTimer = null; }
  if (ed.downloadHideTimer) { clearTimeout(ed.downloadHideTimer); ed.downloadHideTimer = null; }
  ed.pct = 0;
  ed.wasBusy = false;
  ed.downloading = null;
  const status = $('#edStatus');
  if (status) { status.classList.add('hidden'); status.classList.remove('done'); }
  const dl = $('#downloadProgress');
  if (dl) { dl.classList.add('hidden'); dl.classList.remove('done'); }
  const dlBar = $('#downloadProgressBar');
  if (dlBar) dlBar.style.width = '0%';
  const edBar = $('#edProgressBar');
  if (edBar) edBar.style.width = '0%';
  const edPct = $('#edStagePct');
  if (edPct) edPct.textContent = '0%';
}

function openEditor(project) {
  pauseAudio();
  const ed = state.editor;
  ed.project = project;
  ed.params = JSON.parse(JSON.stringify(project.params || project.autoParams || DEFAULT_PARAMS));
  ed.ab = project.files ? 'master' : 'orig';
  ed.autoSwitched = !!project.files;
  ed.origUrl = '';
  ed.masterUrl = '';
  ed.metaProjectId = null;
  ed.pendingCover = null;
  ed.removeCover = false;
  ed.savingTags = false;
  revokeCoverUrl();
  resetProgressUI();
  audio.orig.pause(); audio.master.pause();
  audio.orig.removeAttribute('src'); audio.orig.load();
  audio.master.removeAttribute('src'); audio.master.load();
  $('#studio .studio-grid').classList.add('hidden');
  $('#editor').classList.remove('hidden');
  refreshEditor();
  if (busyStatus(project)) startPolling();
  $('#editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeEditor(silent = false) {
  const ed = state.editor;
  stopPolling();
  pauseAudio();
  resetProgressUI();
  ed.chartGeom = null;
  ed.metaProjectId = null;
  ed.pendingCover = null;
  ed.removeCover = false;
  ed.savingTags = false;
  revokeCoverUrl();
  ed.project = null;
  ed.params = null;
  ed.origUrl = ''; ed.masterUrl = '';
  audio.orig.removeAttribute('src'); audio.orig.load();
  audio.master.removeAttribute('src'); audio.master.load();
  $('#editor').classList.add('hidden');
  $('#studio .studio-grid').classList.remove('hidden');
  if (!silent) {
    renderProjects();
    $('#studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ---- mastering taskbar
function setEditorPct(value) {
  const ed = state.editor;
  const v = Math.max(0, Math.min(100, value));
  ed.pct = v;
  const bar = $('#edProgressBar');
  if (!bar) return;
  bar.style.width = `${v.toFixed(1)}%`;
  $('#edStagePct').textContent = `${Math.round(v)}%`;
  $('#edStatus').setAttribute('aria-valuenow', String(Math.round(v)));
}

function stopCreep() {
  const ed = state.editor;
  if (ed.creepTimer) { clearInterval(ed.creepTimer); ed.creepTimer = null; }
  ed.creeping = false;
  ed.creepStage = null;
}

function renderStatus(p, busy) {
  const ed = state.editor;
  const box = $('#edStatus');
  if (busy) {
    ed.wasBusy = true;
    if (ed.hideStatusTimer) { clearTimeout(ed.hideStatusTimer); ed.hideStatusTimer = null; }
    box.classList.remove('hidden', 'done');
    const stage = STAGE_RANGE[p.stage] ? p.stage : 'queued';
    const range = STAGE_RANGE[stage];
    $('#edStage').textContent = statusLabel(p);
    if (ed.creepStage !== stage || !ed.creeping) {
      const continueFrom = ed.creepStage === stage ? ed.pct : 0;
      stopCreep();
      ed.creepStage = stage;
      ed.creeping = true;
      setEditorPct(Math.max(continueFrom, range[0]));
      ed.creepTimer = setInterval(() => {
        if (!ed.creeping || state.editor.project?.id !== p.id) return;
        const limit = range[1] - 0.8;
        if (ed.pct < limit) setEditorPct(Math.min(limit, ed.pct + 0.5));
      }, 300);
    } else {
      setEditorPct(ed.pct);
    }
    return;
  }
  stopCreep();
  if (p.status === 'done' && ed.wasBusy) {
    ed.wasBusy = false;
    box.classList.remove('hidden');
    box.classList.add('done');
    $('#edStage').textContent = t('st_done');
    setEditorPct(100);
    if (ed.hideStatusTimer) clearTimeout(ed.hideStatusTimer);
    ed.hideStatusTimer = setTimeout(() => {
      ed.hideStatusTimer = null;
      if (state.editor.project?.id === p.id && !busyStatus(state.editor.project)) box.classList.add('hidden');
    }, 1400);
  } else if (!ed.hideStatusTimer) {
    box.classList.add('hidden');
  }
}

function refreshEditor() {
  const p = state.editor.project;
  if (!p) return;
  const busy = busyStatus(p);

  // header
  $('#edTitle').textContent = p.title || p.originalName;
  const src = p.source;
  const metaParts = [];
  metaParts.push(p.originalName);
  metaParts.push(fmtDur(p.duration));
  if (src) metaParts.push(`${fmtSr(src.sampleRate)} · ${src.channels === 1 ? t('mono') : t('stereo')}`);
  if (p.referenceName) metaParts.push(`${t('modeRef')} — ${t('refUsing', { name: p.referenceName })}`);
  $('#edMeta').textContent = metaParts.join(' · ');
  const badge = $('#edModeBadge');
  badge.textContent = p.mode === 'reference' ? t('modeRef') : t('modeAuto');
  badge.className = `badge ${p.mode === 'reference' ? 'ref' : ''}`;

  // status / progress / error
  renderStatus(p, busy);
  const errBox = $('#edError');
  if (p.status === 'error' && p.error) {
    errBox.textContent = p.error;
    errBox.classList.remove('hidden');
  } else {
    errBox.classList.add('hidden');
  }

  $('#renderBtn').disabled = busy;
  $('#renderBtn').textContent = busy ? t('rendering') : t('renderBtn');
  $('#autoBtn').disabled = busy;
  $('#edDelete').disabled = busy;

  syncAudioSources();
  renderStats();
  renderQuality();
  drawChart();
  renderDownloads();
  renderMeta();
  renderPresetChips();
  syncSliders();
  updateAbUI();
  renderProjects();
  postEmbedHeight();
}

// ---- audio / A-B player
function setAudioUrl(which, url) {
  const a = audio[which];
  if (!url) {
    delete a.dataset.url;
    if (a.getAttribute('src')) {
      a.pause();
      a.removeAttribute('src');
      a.load();
    }
    return;
  }
  if (a.dataset.url === url) return;
  const wasPlaying = !a.paused && !a.ended;
  a.dataset.url = url;
  const other = audio[which === 'orig' ? 'master' : 'orig'];
  a.src = url;
  a.load();
  if (which === 'orig' || !other.src) { a.currentTime = 0; }
  if (wasPlaying) a.play().catch(() => {});
}

function syncAudioSources() {
  const p = state.editor.project;
  const id = encodeURIComponent(p.id);
  const origUrl = `api/projects/${id}/audio/original`;
  setAudioUrl('orig', origUrl);
  if (p.files) {
    const masterUrl = `api/projects/${id}/audio/master?v=${p.files.version}`;
    setAudioUrl('master', masterUrl);
  } else {
    setAudioUrl('master', '');
  }
  // A/B sanity
  if (state.editor.ab === 'master' && !p.files) state.editor.ab = 'orig';
  const dur = currentDuration();
  $('#durTime').textContent = fmtDur(dur);
  if (audio.orig.duration) $('#durTime').textContent = fmtDur(Math.max(audio.orig.duration, dur));
  $('#seek').disabled = !p.source;
  applyMuteState();
}

function currentDuration() {
  const p = state.editor.project;
  const a = audio[state.editor.ab];
  if (Number.isFinite(a?.duration) && a.duration > 0) return a.duration;
  if (Number.isFinite(audio.orig.duration) && audio.orig.duration > 0) return audio.orig.duration;
  return p?.duration || 0;
}

function activeAudio() { return state.editor.ab === 'master' ? audio.master : audio.orig; }
function otherAudio() { return state.editor.ab === 'master' ? audio.orig : audio.master; }

function applyMuteState() {
  const a = activeAudio(), o = otherAudio();
  a.muted = false;
  o.muted = true;
}

function updateAbUI() {
  $('#abOrig').classList.toggle('active', state.editor.ab === 'orig');
  $('#abMaster').classList.toggle('active', state.editor.ab === 'master');
  $('#abMaster').disabled = !canMaster();
  updatePlayIcon();
}

function updatePlayIcon() {
  const playing = audio.orig && !audio.orig.paused && !audio.orig.ended;
  const path = $('#playIcon path');
  if (path) {
    path.setAttribute('d', playing ? 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' : 'M8 5.5v13l11-6.5z');
  }
  $('#playBtn').setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

function pauseAudio() {
  audio.orig?.pause();
  audio.master?.pause();
  cancelAnimationFrame(state.editor.rafId);
  state.editor.rafId = 0;
  updatePlayIcon();
}

function syncOtherTo(active, other) {
  if (!other?.src) return;
  const target = active.currentTime;
  if (Math.abs((other.currentTime || 0) - target) > 0.04) {
    try { other.currentTime = Math.min(target, Number.isFinite(other.duration) ? other.duration : target); } catch { /* ignore */ }
  }
}

function togglePlay() {
  const a = activeAudio(), o = otherAudio();
  if (!a.src) return;
  if (a.paused || a.ended) {
    if (a.ended) a.currentTime = 0;
    syncOtherTo(a, o);
    applyMuteState();
    a.play().catch(() => {});
    if (o?.src) o.play().catch(() => {});
    startRaf();
  } else {
    a.pause();
    if (o?.src) o.pause();
    cancelAnimationFrame(state.editor.rafId);
    state.editor.rafId = 0;
  }
  updatePlayIcon();
}

function setAb(mode) {
  if (mode === state.editor.ab) return;
  if (mode === 'master' && !canMaster()) return;
  const cur = activeAudio();
  const wasPlaying = cur && !cur.paused && !cur.ended;
  const pos = cur?.currentTime || 0;
  state.editor.ab = mode;
  const next = activeAudio();
  if (next.src) {
    try { next.currentTime = Math.min(pos, Number.isFinite(next.duration) ? next.duration : pos); } catch { /* ignore */ }
  }
  applyMuteState();
  if (wasPlaying) {
    if (next.src) next.play().catch(() => {});
    const o = otherAudio();
    syncOtherTo(next, o);
    if (o?.src) o.play().catch(() => {});
  }
  updateAbUI();
  updateSeekUI();
}

function updateSeekUI() {
  const a = activeAudio();
  const dur = currentDuration();
  const pos = a?.currentTime || 0;
  const seek = $('#seek');
  if (document.activeElement !== seek || !a || a.paused) {
    seek.value = dur > 0 ? String(Math.round(Math.min(1, pos / dur) * 1000)) : '0';
  }
  $('#curTime').textContent = fmtDur(pos);
  if (dur > 0) $('#durTime').textContent = fmtDur(dur);
  updateChartCursor();
}

function startRaf() {
  if (state.editor.rafId) return;
  const step = () => {
    const a = activeAudio(), o = otherAudio();
    if (!a || a.paused) { state.editor.rafId = 0; updateSeekUI(); return; }
    updateSeekUI();
    if (o?.src && !o.paused && Math.abs(o.currentTime - a.currentTime) > 0.12) {
      try { o.currentTime = a.currentTime; } catch { /* ignore */ }
    }
    state.editor.rafId = requestAnimationFrame(step);
  };
  state.editor.rafId = requestAnimationFrame(step);
}

function wireAudio() {
  audio.orig = $('#audioOrig');
  audio.master = $('#audioMaster');
  for (const key of ['orig', 'master']) {
    const a = audio[key];
    a.addEventListener('play', () => { updatePlayIcon(); if (key === 'orig' || state.editor.ab === 'master') startRaf(); });
    a.addEventListener('pause', () => {
      if (audio.orig.paused && audio.master.paused) updatePlayIcon();
    });
    a.addEventListener('ended', () => {
      const other = audio[key === 'orig' ? 'master' : 'orig'];
      if (!other.paused) other.pause();
      cancelAnimationFrame(state.editor.rafId);
      state.editor.rafId = 0;
      updatePlayIcon();
      updateSeekUI();
    });
    a.addEventListener('loadedmetadata', () => {
      if (key === 'orig') {
        const dur = currentDuration();
        $('#durTime').textContent = fmtDur(dur);
        updateSeekUI();
      }
    });
  }
  $('#playBtn').addEventListener('click', togglePlay);
  $('#abOrig').addEventListener('click', () => setAb('orig'));
  $('#abMaster').addEventListener('click', () => setAb('master'));
  const seek = $('#seek');
  seek.addEventListener('input', () => {
    const dur = currentDuration();
    const t = (Number(seek.value) / 1000) * dur;
    for (const a of [audio.orig, audio.master]) {
      if (a.src) { try { a.currentTime = Math.min(t, Number.isFinite(a.duration) ? a.duration : t); } catch { /* ignore */ } }
    }
    $('#curTime').textContent = fmtDur(t);
    updateChartCursor();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if ($('#editor').classList.contains('hidden') || !$('#authModal').classList.contains('hidden')) return;
    if (e.key === ' ') {
      if (/^(BUTTON|A)$/.test(e.target?.tagName || '')) return;
      e.preventDefault(); togglePlay();
    }
    else if (e.key === 'a' || e.key === 'A') setAb('orig');
    else if (e.key === 'b' || e.key === 'B') setAb('master');
  });
}

// ---- stats
function renderStats() {
  const grid = $('#statsGrid');
  const p = state.editor.project;
  const params = state.editor.params || {};
  const src = p.source;
  const m = p.files ? p.master : null;
  grid.textContent = '';
  if (!src) { grid.append(el('div', { class: 'empty', text: t('st_analyze') })); return; }

  const card = (label, value, unit, sub, cls = '') => el('div', { class: 'stat' },
    el('div', { class: 'stat-label', text: label }),
    el('div', { class: `stat-value ${cls}` }, value, unit ? el('span', { class: 'small muted', text: ` ${unit}` }) : null),
    sub ? el('div', { class: 'stat-sub', text: sub }) : null,
  );

  const lufsDelta = m ? Math.abs(m.integratedLufs - params.targetLufs) : 0;
  const lufsOk = m && lufsDelta <= 0.25;
  grid.append(card(
    t('statLufs'),
    m ? m.integratedLufs.toFixed(1) : '—',
    'LUFS',
    `${t('inputShort')} ${src.integratedLufs.toFixed(1)} · ${t('targetShort')} ${Number(params.targetLufs).toFixed(1)}`
      + (m && lufsDelta > 0.3 ? ` · ${t('lufsLimitNote')}` : ''),
    m ? (lufsOk ? 'ok' : 'warn') : '',
  ));

  const tpOk = m && m.truePeakDb <= params.ceiling + 0.2;
  grid.append(card(
    t('statPeak'),
    m ? m.truePeakDb.toFixed(1) : '—',
    'dBTP',
    `${t('inputShort')} ${src.truePeakDb.toFixed(1)} · ${t('ceilingShort')} ${Number(params.ceiling).toFixed(1)}`,
    m ? (tpOk ? 'ok' : 'warn') : '',
  ));

  grid.append(card(
    t('statLra'),
    m ? m.lra.toFixed(1) : '—',
    'LU',
    `${t('inputShort')} ${src.lra.toFixed(1)} LU`,
  ));

  if (src.isMono) {
    grid.append(card(t('statStereo'), t('mono'), '', t('monoSource'), 'small-val'));
  } else {
    const cur = m || src;
    grid.append(card(
      t('statStereo'),
      cur.sideMidDb.toFixed(1),
      'dB',
      `${t('inputShort')} ${src.sideMidDb.toFixed(1)} dB · ${Number(params.width)}%`,
    ));
  }

  if (m) {
    const nativeExt = p.files?.nativeExt || '.wav';
    const fmts = [nativeExt];
    if (nativeExt !== '.wav') fmts.push('.wav');
    if (nativeExt !== '.mp3') fmts.push('.mp3');
    grid.append(card(
      t('statFormat'),
      fmts.map((e) => FMT_SHORT[e] || 'WAV').join(' · '),
      '',
      `${fmtSr(m.sampleRate)} · ${m.channels === 1 ? t('mono') : t('stereo')}`,
      'small-val ok',
    ));
  } else {
    grid.append(card(t('statFormat'), '—', '', `${fmtSr(src.sampleRate)} · ${src.channels === 1 ? t('mono') : t('stereo')}`, 'small-val'));
  }
}

// ---- clipping / distortion report
function fmtPct(v) {
  const n = Number(v) || 0;
  if (n === 0) return '0%';
  if (n < 0.01) return '<0.01%';
  return `${Number(n.toFixed(2))}%`;
}

function clipStatus(clip) {
  if (!clip) return '';
  if (clip.clippedPercent >= 0.5 || clip.flatTopPercent >= 0.25) return 'err';
  if (clip.clippedPercent > 0 || clip.clipRuns > 0) return 'warn';
  return 'ok';
}

function renderQuality() {
  const card = $('#qualityCard');
  const grid = $('#qualityGrid');
  const verdict = $('#qualityVerdict');
  const p = state.editor.project;
  const params = state.editor.params || {};
  const src = p.source;
  const m = p.files ? p.master : null;
  if (!src) { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  grid.textContent = '';
  const srcClip = src.clip;
  if (!srcClip) {
    verdict.className = 'badge';
    verdict.textContent = '—';
    grid.append(el('div', { class: 'q-empty', text: t('chartNoData') }));
    return;
  }
  const items = [];
  const add = (label, value, sub, status) => items.push({ label, value, sub, status });
  const clipSub = (clip) => (clip.clippedPercent > 0 || clip.clipRuns > 0
    ? `${t('qFlatTop')} ${fmtPct(clip.flatTopPercent)} · ${clip.clipRuns} ${t('qRuns')} · ${Number(clip.maxRunMs || 0)} ms`
    : t('qNone'));

  // 1. clipping baked into the uploaded source
  add(t('qSrcClip'), fmtPct(srcClip.clippedPercent), clipSub(srcClip), clipStatus(srcClip));

  // 2. clipping in the rendered master
  const mClip = m?.clip || null;
  if (m && mClip) {
    add(t('qMasterClip'), fmtPct(mClip.clippedPercent), clipSub(mClip), clipStatus(mClip));
  } else {
    add(t('qMasterClip'), '—', t('chartNoMaster'), '');
  }

  // 3. true peak (inter-sample overs above 0 dBFS are a distortion risk)
  // True peak of the master plus the lossy encodes (MP3 / M4A / OGG / Opus can overshoot).
  const tp = m ? m.truePeakDb : src.truePeakDb;
  const lossy = Array.isArray(m?.lossy) ? m.lossy : [];
  const worstTp = Math.max(tp, ...lossy.map((l) => Number(l.truePeakDb) || -99));
  const tpStatus = worstTp > 0.3 ? 'err' : worstTp > 0.05 ? 'warn' : 'ok';
  const tpSub = m
    ? [
      `${t('ceilingShort')} ${Number(params.ceiling).toFixed(1)}`,
      ...lossy.map((l) => `${l.label} ${Number(l.truePeakDb).toFixed(1)}`),
      `${t('legendSource')} ${src.truePeakDb.toFixed(1)}`,
    ].join(' · ')
    : t('legendSource');
  add(t('qTruePeak'), `${Number(tp).toFixed(1)} dBTP`, tpSub, tpStatus);

  // 4. peak-to-loudness ratio: too low means heavily squashed / distortion-prone
  const srcPlr = srcClip.plr ?? (src.truePeakDb - src.integratedLufs);
  const plr = (mClip?.plr ?? (m ? m.truePeakDb - m.integratedLufs : srcPlr));
  const plrStatus = plr < 6 ? 'err' : plr < 8 ? 'warn' : 'ok';
  add(t('qPlr'), `${Number(plr).toFixed(1)} dB`,
    m ? `LRA ${src.lra.toFixed(1)} → ${m.lra.toFixed(1)} LU · ${t('legendSource')} ${Number(srcPlr).toFixed(1)} dB`
      : `${t('legendSource')} · LRA ${src.lra.toFixed(1)} LU`,
    m ? plrStatus : '');

  const statuses = items.map((it) => it.status).filter(Boolean);
  const worst = statuses.includes('err') ? 'err' : statuses.includes('warn') ? 'warn' : 'ok';
  verdict.className = `badge ${worst}`;
  verdict.textContent = worst === 'ok' ? t('qClean') : worst === 'warn' ? t('qWarn') : t('qErr');

  for (const it of items) {
    grid.append(el('div', { class: `q-item${it.status ? ` q-${it.status}` : ''}` },
      el('div', { class: 'q-label', text: it.label }),
      el('div', { class: 'q-value', text: it.value }),
      it.sub ? el('div', { class: 'q-sub', text: it.sub }) : null,
    ));
  }
}

// ---- chart
// Standalone uses the MasterLab palette; embedded uses the AI Music Battle palette
// (grey original, #00B8FF master, #FF7A82 target, #FF3B45 clipping).
function chartPalette() {
  return EMBEDDED
    ? { src: '#A1A8B8', master: '#00B8FF', master2: '#0066FF', target: '#FF7A82', area: 'rgba(0,184,255,0.10)', clip: '#FF3B45' }
    : { src: '#98a3ba', master: '#22d3ee', master2: '#7c8cff', target: '#c9bcff', area: 'rgba(34,211,238,0.09)', clip: '#fb7185' };
}

function markerLine(x1, y1, x2, y2, cls, dash) {
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${cls}" stroke-width="1"${dash ? ' stroke-dasharray="3 4"' : ''}/>`;
}
function pathLine(points) {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

const CHART_TABS = ['wave', 'tone', 'level'];

function setChartTab(tab) {
  if (!CHART_TABS.includes(tab)) return;
  state.editor.chartTab = tab;
  updateChartTabs();
  drawChart();
}

function updateChartTabs() {
  const tab = CHART_TABS.includes(state.editor.chartTab) ? state.editor.chartTab : 'wave';
  for (const btn of $$('.chart-tab')) btn.classList.toggle('active', btn.dataset.chart === tab);
  const target = $('[data-legend="target"]');
  if (target) target.classList.toggle('hidden', tab !== 'tone');
}

function emptyChart(svg, W, H, text) {
  svg.innerHTML = `<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`
    + `<text x="${(W / 2).toFixed(1)}" y="${(H / 2).toFixed(1)}" text-anchor="middle" font-size="12" fill="#8d98b2">${escapeXml(text)}</text>`;
}

function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function timeAxis(parts, x0, x1, spanSec, top, bottom, labelY) {
  const steps = 4;
  for (let k = 0; k <= steps; k++) {
    const frac = k / steps;
    const x = x0 + frac * (x1 - x0);
    parts.push(markerLine(x, top, x, bottom, 'rgba(255,255,255,0.07)', true));
    const anchor = k === 0 ? 'start' : k === steps ? 'end' : 'middle';
    parts.push(`<text x="${x.toFixed(1)}" y="${labelY}" text-anchor="${anchor}" font-size="10" fill="#7f8aa3">${fmtDur(spanSec * frac)}</text>`);
  }
}

function chartSpan(p) {
  const src = p.source || {};
  const m = p.files ? p.master : null;
  return Math.max(
    Number(p.duration) || 0,
    Number(src.analyzedSeconds) || 0,
    Number(m?.analyzedSeconds) || 0,
    0.5,
  );
}

function drawChart() {
  const svg = $('#toneChart');
  const p = state.editor.project;
  if (!svg) return;
  if (!p) { svg.innerHTML = ''; return; }
  const W = Math.max(320, Math.round(svg.clientWidth || svg.parentElement?.clientWidth || 640));
  const H = 220;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  updateChartTabs();
  const tab = state.editor.chartTab || 'wave';
  state.editor.chartGeom = null;
  svg.classList.toggle('seekable', tab !== 'tone');
  if (tab === 'wave') drawWaveChart(svg, p, W, H);
  else if (tab === 'level') drawLevelChart(svg, p, W, H);
  else drawToneChart(svg, p, W, H);
  updateChartCursor();
}

// Playhead cursor on the time-based charts (waveform / loudness over time).
function updateChartCursor() {
  const geom = state.editor.chartGeom;
  if (!geom) return;
  const node = document.getElementById('chartCursor');
  if (!node) return;
  const a = activeAudio();
  const pos = Number(a?.currentTime) || 0;
  const frac = clamp(pos / geom.span, 0, 1);
  const x = geom.x0 + frac * (geom.x1 - geom.x0);
  node.setAttribute('transform', `translate(${x.toFixed(1)},0)`);
}

function cursorMarkup(top, bottom, x = 0) {
  return `<g id="chartCursor" pointer-events="none" transform="translate(${x.toFixed(1)},0)">`
    + `<line x1="0" y1="${top}" x2="0" y2="${bottom}" stroke="#ffffff" stroke-width="1.5" opacity="0.9"/>`
    + `<path d="M-5 ${top} L5 ${top} L0 ${top + 8} Z" fill="#ffffff" opacity="0.95"/></g>`;
}

function drawToneChart(svg, p, W, H) {
  const src = p.source;
  if (!src?.bandsNorm?.length) { emptyChart(svg, W, H, t('st_analyze')); return; }
  const padL = 34, padR = 12, padT = 12, padB = 24;
  const N = src.bandsNorm.length;
  const yMin = -26, yMax = 20;
  const X = (i) => padL + (i / (N - 1)) * (W - padL - padR);
  const Y = (v) => padT + ((yMax - clamp(v, yMin, yMax)) / (yMax - yMin)) * (H - padT - padB);
  const parts = [];
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`);
  for (const v of [20, 10, 0, -10, -20]) {
    const y = Y(v);
    parts.push(markerLine(padL, y, W - padR, y, 'rgba(255,255,255,0.08)', false));
    parts.push(`<text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#7f8aa3">${v > 0 ? '+' + v : v}</text>`);
  }
  // frequency ticks (100 Hz, 1 kHz, 10 kHz)
  const ticks = [[6, '100'], [16, '1k'], [26, '10k']];
  for (const [idx, label] of ticks) {
    if (idx >= N) continue;
    const x = X(idx);
    parts.push(markerLine(x, padT, x, H - padB, 'rgba(255,255,255,0.07)', true));
    parts.push(`<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#7f8aa3">${label} Hz</text>`);
  }
  const pal = chartPalette();
  const srcPts = src.bandsNorm.map((v, i) => [X(i), Y(v)]);
  const curve = Array.isArray(state.editor.params?.curve) ? state.editor.params.curve : new Array(N).fill(0);
  const tgtPts = src.bandsNorm.map((v, i) => [X(i), Y(v + (Number(curve[i]) || 0))]);
  parts.push(`<polyline points="${pathLine(tgtPts)}" fill="none" stroke="${pal.target}" stroke-width="1.6" stroke-dasharray="5 5" stroke-linejoin="round" opacity="0.9"/>`);
  parts.push(`<polyline points="${pathLine(srcPts)}" fill="none" stroke="${pal.src}" stroke-width="1.8" stroke-linejoin="round" opacity="0.85"/>`);
  const m = p.files ? p.master : null;
  if (m?.bandsNorm?.length === N) {
    const mPts = m.bandsNorm.map((v, i) => [X(i), Y(v)]);
    const area = `${pathLine([...mPts, [X(N - 1), Y(yMin)], [X(0), Y(yMin)]])}`;
    parts.push(`<polygon points="${area}" fill="${pal.area}"/>`);
    parts.push(`<polyline points="${pathLine(mPts)}" fill="none" stroke="${pal.master}" stroke-width="2.6" stroke-linejoin="round"/>`);
  }
  svg.innerHTML = parts.join('');
}

// Two waveform lanes (source on top, master below), mirrored around the centre line,
// with a shared dBFS full-scale height so the loudness gain is visible.
function drawWaveChart(svg, p, W, H) {
  const src = p.source;
  const m = p.files ? p.master : null;
  const srcPeaks = Array.isArray(src?.wavePeaks) ? src.wavePeaks : null;
  const mPeaks = Array.isArray(m?.wavePeaks) ? m.wavePeaks : null;
  if (!srcPeaks) { emptyChart(svg, W, H, t('chartNoData')); return; }
  const padL = 12, padR = 12, padT = 6, padB = 22, gap = 8;
  const laneH = (H - padT - padB - gap) / 2;
  const plotW = W - padL - padR;
  const span = chartSpan(p);
  const pal = chartPalette();
  const parts = [];
  parts.push('<defs><linearGradient id="mlWaveMaster" x1="0" y1="0" x2="0" y2="1">'
    + `<stop offset="0" stop-color="${pal.master}"/><stop offset="1" stop-color="${pal.master2}"/></linearGradient></defs>`);
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`);
  timeAxis(parts, padL, W - padR, span, padT, H - padB, H - 7);

  const lanes = [
    {
      top: padT, peaks: srcPeaks, seconds: Number(src.analyzedSeconds) || span, fill: pal.src,
      label: t('legendSource'), empty: t('chartNoData'),
      clip: src.clip || null, clipBuckets: src.clipBuckets || null,
    },
    {
      top: padT + laneH + gap, peaks: mPeaks, seconds: Number(m?.analyzedSeconds) || span,
      fill: 'url(#mlWaveMaster)', label: t('legendMaster'), empty: t('chartNoMaster'),
      clip: m?.clip || null, clipBuckets: m?.clipBuckets || null,
    },
  ];
  for (const lane of lanes) {
    const cy = lane.top + laneH / 2;
    parts.push(`<rect x="${padL}" y="${lane.top.toFixed(1)}" width="${plotW}" height="${laneH.toFixed(1)}" rx="8" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)"/>`);
    parts.push(markerLine(padL, cy, W - padR, cy, 'rgba(255,255,255,0.09)', false));
    if (!lane.peaks?.length) {
      parts.push(`<text x="${(padL + plotW / 2).toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#8d98b2">${escapeXml(lane.empty)}</text>`);
      continue;
    }
    const n = lane.peaks.length;
    const dataW = plotW * Math.min(1, (lane.seconds || span) / span);
    const half = laneH / 2 - 5;
    const barW = Math.max(1, (dataW / n) * 0.72);
    let maxPeak = 0;
    for (const pk of lane.peaks) if (pk > maxPeak) maxPeak = pk;
    const isGrad = lane.fill.startsWith('url');
    const clipFlags = Array.isArray(lane.clipBuckets) ? lane.clipBuckets : null;
    for (let i = 0; i < n; i++) {
      const pk = clamp(Number(lane.peaks[i]) || 0, 0, 1);
      const h = Math.max(0.6, pk * half);
      const x = padL + ((i + 0.5) / n) * dataW - barW / 2;
      // Buckets that contain full-scale flat tops are painted red.
      const isClip = !!(clipFlags && clipFlags[i]);
      const fill = isClip ? pal.clip : lane.fill;
      const opacity = isClip ? 0.95 : (isGrad ? 0.95 : 0.8);
      parts.push(`<rect x="${x.toFixed(1)}" y="${(cy - h).toFixed(1)}" width="${barW.toFixed(2)}" height="${(2 * h).toFixed(1)}" rx="0.8" fill="${fill}" opacity="${opacity}"/>`);
    }
    const peakDb = maxPeak > 0 ? 20 * Math.log10(maxPeak) : -99;
    let label = `${lane.label} · ${t('peakShort')} ${peakDb.toFixed(1)} dBFS`;
    if (lane.clip && lane.clip.clippedPercent > 0) {
      label += ` · ${t('clipShort')} ${fmtPct(lane.clip.clippedPercent)}`;
    }
    const labelW = Math.min(plotW - 16, label.length * 5.8 + 14);
    parts.push(`<rect x="${padL + 5}" y="${(lane.top + 4).toFixed(1)}" width="${labelW.toFixed(1)}" height="15" rx="5" fill="rgba(9,12,22,0.72)"/>`);
    parts.push(`<text x="${padL + 11}" y="${(lane.top + 14.5).toFixed(1)}" font-size="10" font-weight="600" fill="#dbe3f3">${escapeXml(label)}</text>`);
  }
  parts.push(cursorMarkup(padT, H - padB));
  state.editor.chartGeom = { x0: padL, x1: W - padR, span, top: padT, bottom: H - padB };
  svg.innerHTML = parts.join('');
}

// RMS level (dBFS) over time for the source and the master.
function drawLevelChart(svg, p, W, H) {
  const src = p.source;
  const m = p.files ? p.master : null;
  const srcLv = Array.isArray(src?.levelDb) ? src.levelDb : null;
  const mLv = Array.isArray(m?.levelDb) ? m.levelDb : null;
  if (!srcLv) { emptyChart(svg, W, H, t('chartNoData')); return; }
  const padL = 40, padR = 12, padT = 14, padB = 22;
  const yMin = -60, yMax = 0;
  const plotW = W - padL - padR;
  const span = chartSpan(p);
  const Y = (v) => padT + ((yMax - clamp(v, yMin, yMax)) / (yMax - yMin)) * (H - padT - padB);
  const pal = chartPalette();
  const parts = [];
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`);
  for (const v of [0, -12, -24, -36, -48, -60]) {
    const y = Y(v);
    parts.push(markerLine(padL, y, W - padR, y, 'rgba(255,255,255,0.08)', false));
    parts.push(`<text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#7f8aa3">${v === 0 ? '0' : `−${Math.abs(v)}`}</text>`);
  }
  parts.push(`<text x="${W - padR}" y="${padT - 4}" text-anchor="end" font-size="9" fill="#7f8aa3">dBFS</text>`);
  timeAxis(parts, padL, W - padR, span, padT, H - padB, H - 7);

  const lineFor = (arr, seconds, color, width, fillArea) => {
    const n = arr.length;
    const dataW = plotW * Math.min(1, (seconds || span) / span);
    const pts = arr.map((v, i) => [padL + ((i + 0.5) / n) * dataW, Y(Number(v) || yMin)]);
    if (fillArea) {
      const base = Y(yMin);
      const area = pathLine([...pts, [pts[pts.length - 1][0], base], [pts[0][0], base]]);
      parts.push(`<polygon points="${area}" fill="${pal.area}"/>`);
    }
    parts.push(`<polyline points="${pathLine(pts)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" opacity="${fillArea ? 1 : 0.85}"/>`);
  };
  if (mLv) lineFor(mLv, Number(m.analyzedSeconds) || span, pal.master, 2.4, true);
  lineFor(srcLv, Number(src.analyzedSeconds) || span, pal.src, 1.8, false);
  if (!mLv) {
    const note = p.status === 'done' ? t('chartNoData') : t('chartNoMaster');
    parts.push(`<text x="${(padL + plotW / 2).toFixed(1)}" y="${(padT + 16).toFixed(1)}" text-anchor="middle" font-size="11" fill="#8d98b2">${escapeXml(note)}</text>`);
  }
  parts.push(cursorMarkup(padT, H - padB));
  state.editor.chartGeom = { x0: padL, x1: W - padR, span, top: padT, bottom: H - padB };
  svg.innerHTML = parts.join('');
}

// ---- downloads
function origExt(p) {
  const n = String(p.originalName || '');
  const i = n.lastIndexOf('.');
  return i >= 0 ? n.slice(i).toLowerCase() : '.wav';
}

function setLinkState(a, enabled, href, text) {
  a.classList.toggle('disabled', !enabled);
  if (enabled) {
    a.href = href;
    a.removeAttribute('aria-disabled');
    a.setAttribute('download', '');
  } else {
    a.removeAttribute('href');
    a.setAttribute('aria-disabled', 'true');
  }
  if (text !== undefined) a.textContent = text;
}

function nativeFormatLabel(ext, bits) {
  if (ext === '.wav') return bits === 16 ? t('fmtWav16') : bits === 32 ? t('fmtWav32') : t('fmtWav');
  if (ext === '.flac') return bits === 16 ? t('fmtFlac16') : t('fmtFlac');
  if (ext === '.aiff') return bits === 16 ? t('fmtAiff16') : t('fmtAiff');
  return t(FMT_LABELS[ext] || 'fmtWav');
}

function renderDownloads() {
  const p = state.editor.project;
  const f = p.files;
  const id = encodeURIComponent(p.id);
  const dlNative = $('#dlNative'), dlWav = $('#dlWav'), dlMp3 = $('#dlMp3'), dlOrig = $('#dlOrig');
  dlOrig.href = `api/projects/${id}/audio/original?download=1`;
  dlOrig.setAttribute('download', p.originalName || 'original');
  const srcExt = origExt(p);
  const rate = p.master?.sampleRate || p.source?.sampleRate || 0;
  if (f) {
    const nativeExt = f.nativeExt || '.wav';
    const nativeBits = f.nativeBits ?? null;
    const nativeLabel = nativeFormatLabel(nativeExt, nativeBits);
    const nativeText = `${t('dlNativePrefix')} ${nativeLabel} · ${fmtSr(rate)}${f.nativeBytes ? ` · ${fmtBytes(f.nativeBytes)}` : ''}`;
    setLinkState(dlNative, true, `api/projects/${id}/audio/native?download=1&v=${f.version}`, nativeText);
    // The 24-bit WAV alternative is hidden only when the native output already is WAV 24-bit.
    if (nativeExt === '.wav' && (nativeBits === 24 || nativeBits === null)) {
      dlWav.classList.add('hidden');
    } else {
      dlWav.classList.remove('hidden');
      setLinkState(dlWav, true, `api/projects/${id}/audio/master.wav?download=1&v=${f.version}`,
        `${t('dlWav')}${f.wavBytes ? ` · ${fmtBytes(f.wavBytes)}` : ''}`);
    }
    if (nativeExt === '.mp3') {
      dlMp3.classList.add('hidden');
    } else {
      dlMp3.classList.remove('hidden');
      setLinkState(dlMp3, true, `api/projects/${id}/audio/master.mp3?download=1&v=${f.version}`,
        `${t('dlMp3')}${f.mp3Bytes ? ` · ${fmtBytes(f.mp3Bytes)}` : ''}`);
    }
  } else {
    const label = nativeFormatLabel(srcExt, p.source?.bits ?? null);
    setLinkState(dlNative, false, '', `${t('dlNativePrefix')} ${label}${rate ? ` · ${fmtSr(rate)}` : ''}`);
    dlWav.classList.remove('hidden');
    dlMp3.classList.remove('hidden');
    setLinkState(dlWav, false, '', t('dlWav'));
    setLinkState(dlMp3, false, '', t('dlMp3'));
  }
}

// ---- controls
const PARAM_DEFS = [
  { key: 'targetLufs', min: -20, max: -6, step: 0.5 },
  { key: 'ceiling', min: -3, max: 0, step: 0.1 },
  { key: 'low', min: -9, max: 9, step: 0.5 },
  { key: 'mid', min: -9, max: 9, step: 0.5 },
  { key: 'high', min: -9, max: 9, step: 0.5 },
  { key: 'compress', min: 0, max: 100, step: 1 },
  { key: 'width', min: 50, max: 180, step: 1 },
  { key: 'warmth', min: 0, max: 100, step: 1 },
  { key: 'highpass', min: 0, max: 120, step: 5 },
];

function fmtParam(key, value) {
  const v = Number(value);
  if (key === 'targetLufs') return `${v.toFixed(1)} LUFS`;
  if (key === 'ceiling') return `${v.toFixed(1)} dBTP`;
  if (['low', 'mid', 'high'].includes(key)) return `${v > 0 ? '+' : ''}${v.toFixed(1)} ${t('unitDb')}`;
  if (key === 'highpass') return v <= 0 ? t('off') : `${v} ${t('unitHz')}`;
  return `${v}${t('unitPct')}`;
}

function buildSliders() {
  const wrap = $('#sliders');
  wrap.textContent = '';
  for (const def of PARAM_DEFS) {
    const out = el('output', { text: '' });
    const label = el('label', { text: '' });
    const input = el('input', {
      type: 'range', min: String(def.min), max: String(def.max), step: String(def.step), value: '0',
      'data-param': def.key,
      oninput: () => {
        const params = state.editor.params;
        if (!params) return;
        params[def.key] = Number(input.value);
        out.textContent = fmtParam(def.key, params[def.key]);
        renderPresetChips();
      },
    });
    const hint = el('div', { class: 'hint', text: '' });
    wrap.append(el('div', { class: 'slider', 'data-slider': def.key },
      el('div', { class: 'slider-top' }, label, out), input, hint,
    ));
  }
  state.editor.slidersBuilt = true;
}

function syncSliders() {
  const p = state.editor.project;
  if (!p) return;
  if (!state.editor.slidersBuilt) buildSliders();
  const params = state.editor.params || {};
  const busy = busyStatus(p);
  const isMono = !!p.source?.isMono;
  for (const def of PARAM_DEFS) {
    const row = $(`[data-slider="${def.key}"]`);
    if (!row) continue;
    const input = $('input', row);
    const out = $('output', row);
    const label = $('label', row);
    const hint = $('.hint', row);
    const value = Number(params[def.key] ?? 0);
    label.textContent = t(`p_${def.key}`);
    if (def.key === 'width' && isMono) hint.textContent = t('widthMonoHint');
    else hint.textContent = t(`h_${def.key}`);
    out.textContent = fmtParam(def.key, value);
    if (document.activeElement !== input) input.value = String(value);
    const disabled = busy || (def.key === 'width' && isMono);
    input.disabled = disabled;
    row.classList.toggle('disabled', disabled);
  }
  renderRateSelect();
}

const RATE_OPTIONS = [
  { value: 'source', group: 'source' },
  { value: '22050', group: 'low' },
  { value: '32000', group: 'low' },
  { value: '44100', group: 'std' },
  { value: '48000', group: 'std' },
  { value: '88200', group: 'hi' },
  { value: '96000', group: 'hi' },
  { value: '192000', group: 'hi' },
];

function renderRateSelect() {
  const sel = $('#outRateSelect');
  const p = state.editor.project;
  if (!sel || !p) return;
  const params = state.editor.params || {};
  const busy = busyStatus(p);
  const srcSr = p.source?.sampleRate || p.master?.sampleRate || 44100;
  const resolvedSr = srcSr < 44100 ? 44100 : Math.min(srcSr, 192000);
  const current = String(params.outSampleRate ?? 'source');
  sel.textContent = '';
  const groupLabels = { low: t('rateLowGroup'), std: t('rateStdGroup'), hi: t('rateHiGroup') };
  const els = {};
  for (const opt of RATE_OPTIONS) {
    let parent = sel;
    if (opt.group !== 'source') {
      if (!els[opt.group]) {
        els[opt.group] = el('optgroup', { label: groupLabels[opt.group] });
        sel.append(els[opt.group]);
      }
      parent = els[opt.group];
    }
    const n = Number(opt.value);
    let label;
    if (opt.value === 'source') label = `${t('rateSource')} (${fmtSr(resolvedSr)})`;
    else if (opt.group === 'hi') label = `${fmtSr(n)} — Hi-Res`;
    else if (opt.group === 'low') label = `${fmtSr(n)} — ${t('rateLower')}`;
    else label = `${fmtSr(n)}${n === 44100 ? ' — CD' : ''}`;
    parent.append(el('option', { value: opt.value, text: label }));
  }
  sel.value = RATE_OPTIONS.some((o) => o.value === current) ? current : 'source';
  sel.disabled = busy;
  sel.onchange = () => {
    if (!state.editor.params) return;
    state.editor.params.outSampleRate = sel.value;
  };
}

function renderPresetChips() {
  const wrap = $('#presetChips');
  if (!wrap) return;
  const params = state.editor.params || {};
  const busy = busyStatus(state.editor.project);
  wrap.textContent = '';
  for (const preset of state.config.presets) {
    const active = Math.abs(Number(params.targetLufs) - preset.targetLufs) < 0.01
      && Math.abs(Number(params.ceiling) - preset.ceiling) < 0.01;
    wrap.append(el('button', {
      type: 'button', class: `preset-chip${active ? ' active' : ''}`, text: presetName(preset), title: presetHint(preset),
      disabled: busy,
      onclick: () => {
        if (!state.editor.params || busyStatus(state.editor.project)) return;
        state.editor.params.targetLufs = preset.targetLufs;
        state.editor.params.ceiling = preset.ceiling;
        state.editor.params.preset = preset.id;
        syncSliders();
        renderPresetChips();
      },
    }));
  }
}

async function onRenderClick() {
  const p = state.editor.project;
  if (!p || busyStatus(p)) return;
  const params = state.editor.params;
  try {
    const data = await api(`api/projects/${encodeURIComponent(p.id)}/render`, { method: 'POST', body: params });
    saveLastParams(params);
    state.editor.project = data.project;
    state.editor.autoSwitched = false;
    resetProgressUI();
    refreshEditor();
    startPolling();
    toast(t('msg_renderQueued'));
  } catch (e) {
    if (e.code === 'busy') {
      toast(errText('busy'), 'err');
      startPolling();
    } else {
      toast(errText(e.code), 'err');
    }
  }
}

function onAutoClick() {
  const p = state.editor.project;
  if (!p || busyStatus(p)) return;
  const auto = p.autoParams || p.params;
  state.editor.params = JSON.parse(JSON.stringify(auto));
  syncSliders();
  renderPresetChips();
  toast(t('msg_auto'));
}

// ---- downloads with progress taskbar
function cleanBaseName(title) {
  const base = String(title || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return base || 'master';
}

// Download filename for the mastered file of a given kind ('native' | 'wav' | 'mp3').
function masterFileName(p, kind) {
  const f = p.files || {};
  const base = cleanBaseName(p.title || String(p.originalName || '').replace(/\.[^.]+$/, ''));
  if (kind === 'mp3') return `${base} - master.mp3`;
  if (kind === 'wav') return `${base} - master 24-bit.wav`;
  const ext = (f.nativeExt || '.wav').replace(/^\./, '');
  const bits = f.nativeBits;
  const depth = (ext === 'wav' || ext === 'flac' || ext === 'aiff') && bits ? ` ${bits}-bit` : '';
  return `${base} - master${depth}.${ext}`;
}

function setDownloadBar(pct, label, done = false) {
  const box = $('#downloadProgress');
  box.classList.remove('hidden');
  box.classList.toggle('done', done);
  const v = Math.max(0, Math.min(100, pct));
  box.setAttribute('aria-valuenow', String(Math.round(v)));
  $('#downloadProgressBar').style.width = `${v.toFixed(1)}%`;
  $('#downloadProgressPct').textContent = `${Math.round(v)}%`;
  if (label) $('#downloadProgressLabel').textContent = label;
}

function hideDownloadBarSoon() {
  const ed = state.editor;
  if (ed.downloadHideTimer) clearTimeout(ed.downloadHideTimer);
  ed.downloadHideTimer = setTimeout(() => {
    ed.downloadHideTimer = null;
    if (!ed.downloading) {
      $('#downloadProgress').classList.add('hidden');
      $('#downloadProgress').classList.remove('done');
    }
  }, 1600);
}

async function downloadWithProgress(kind) {
  const p = state.editor.project;
  const ed = state.editor;
  if (!p?.files || ed.downloading) return;
  const id = encodeURIComponent(p.id);
  const nativeExt = (p.files.nativeExt || '.wav').replace(/^\./, '');
  const ext = kind === 'native' ? nativeExt : kind;
  const url = kind === 'native'
    ? `api/projects/${id}/audio/native?download=1`
    : kind === 'wav'
      ? `api/projects/${id}/audio/master.wav?download=1`
      : `api/projects/${id}/audio/master.mp3?download=1`;
  const filename = masterFileName(p, kind);
  ed.downloading = kind;
  if (ed.downloadHideTimer) { clearTimeout(ed.downloadHideTimer); ed.downloadHideTimer = null; }
  const links = [$('#dlNative'), $('#dlWav'), $('#dlMp3')];
  for (const a of links) a.classList.add('busy');
  setDownloadBar(0, `${t('downloading')}: ${filename}`);
  let ok = false;
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok || !res.body) throw new Error(`http_${res.status}`);
    const total = Number(res.headers.get('content-length')) || 0;
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      const pct = total > 0 ? Math.min(99, (received / total) * 100) : 50;
      setDownloadBar(pct, `${t('downloading')}: ${filename}`);
    }
    const blob = new Blob(chunks, { type: AUDIO_MIME[ext] || 'application/octet-stream' });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 60000);
    ok = true;
    ed.downloading = null;
    setDownloadBar(100, `${t('downloadReady')}: ${filename}`, true);
    hideDownloadBarSoon();
  } catch (e) {
    $('#downloadProgress').classList.add('hidden');
    $('#downloadProgress').classList.remove('done');
    toast(t('downloadFailed'), 'err');
    // Fallback: let the browser handle the download directly.
    const fallback = document.createElement('a');
    fallback.href = url;
    fallback.style.display = 'none';
    document.body.append(fallback);
    fallback.click();
    fallback.remove();
  } finally {
    if (ok || ed.downloading === kind) ed.downloading = null;
    for (const a of links) {
      a.classList.remove('busy');
      if (a.classList.contains('disabled')) a.setAttribute('aria-disabled', 'true');
    }
  }
}

// ---- metadata (standard tags + cover art)
const TAG_INPUT_IDS = {
  title: 'tagTitle', artist: 'tagArtist', album: 'tagAlbum', year: 'tagYear',
  genre: 'tagGenre', track: 'tagTrack', comment: 'tagComment',
};

function revokeCoverUrl() {
  const ed = state.editor;
  if (ed.coverObjectUrl) {
    URL.revokeObjectURL(ed.coverObjectUrl);
    ed.coverObjectUrl = null;
  }
}

function fillMetaInputs(p) {
  const tags = p.tags || {};
  for (const [k, id] of Object.entries(TAG_INPUT_IDS)) {
    const node = document.getElementById(id);
    if (node) node.value = tags[k] || '';
  }
}

function renderMeta(force = false) {
  const p = state.editor.project;
  const ed = state.editor;
  if (!p) return;
  if (ed.metaProjectId !== p.id) {
    ed.metaProjectId = p.id;
    ed.pendingCover = null;
    ed.removeCover = false;
    ed.savingTags = false;
    revokeCoverUrl();
    fillMetaInputs(p);
  } else if (force) {
    fillMetaInputs(p);
  }
  const busy = busyStatus(p) || ed.savingTags;
  const saveBtn = $('#saveTagsBtn');
  if (saveBtn) {
    saveBtn.disabled = busy;
    saveBtn.textContent = ed.savingTags ? t('tagsSaving') : t('saveTags');
  }
  const pickBtn = $('#coverPick');
  if (pickBtn) pickBtn.disabled = busy;
  const img = $('#coverPreview');
  const removeBtn = $('#coverRemove');
  if (!img || !removeBtn) return;
  const showPending = !!ed.pendingCover;
  const showServer = !showPending && !ed.removeCover && !!p.hasCover;
  if (showPending && ed.coverObjectUrl) {
    img.src = ed.coverObjectUrl;
    img.classList.remove('hidden');
  } else if (showServer) {
    img.src = `api/projects/${encodeURIComponent(p.id)}/audio/cover?v=${encodeURIComponent(p.updatedAt || '')}`;
    img.classList.remove('hidden');
  } else {
    img.removeAttribute('src');
    img.classList.add('hidden');
  }
  removeBtn.classList.toggle('hidden', !(showPending || showServer));
  removeBtn.disabled = busy;
}

function onCoverPicked(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type || '') || !/\.(jpe?g|png|webp)$/i.test(file.name || '')) {
    toast(t('err_bad_cover'), 'err');
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    toast(t('err_cover_too_large'), 'err');
    return;
  }
  const ed = state.editor;
  revokeCoverUrl();
  ed.pendingCover = file;
  ed.removeCover = false;
  ed.coverObjectUrl = URL.createObjectURL(file);
  renderMeta();
}

function onCoverRemoveClick() {
  const ed = state.editor;
  const p = state.editor.project;
  if (!p) return;
  revokeCoverUrl();
  ed.pendingCover = null;
  ed.removeCover = !!p.hasCover;
  renderMeta();
}

async function onSaveTags() {
  const p = state.editor.project;
  const ed = state.editor;
  if (!p || busyStatus(p) || ed.savingTags) return;
  ed.savingTags = true;
  renderMeta();
  const id = encodeURIComponent(p.id);
  try {
    const body = {};
    for (const [k, inputId] of Object.entries(TAG_INPUT_IDS)) body[k] = document.getElementById(inputId).value;
    let data = await api(`api/projects/${id}/tags`, { method: 'PUT', body });
    if (ed.pendingCover) {
      const fd = new FormData();
      fd.append('cover', ed.pendingCover, ed.pendingCover.name);
      data = await api(`api/projects/${id}/cover`, { method: 'PUT', body: fd });
      ed.pendingCover = null;
      ed.removeCover = false;
      revokeCoverUrl();
    } else if (ed.removeCover && data.project.hasCover) {
      data = await api(`api/projects/${id}/cover`, { method: 'DELETE' });
      ed.removeCover = false;
    }
    state.editor.project = data.project;
    ed.savingTags = false;
    fillMetaInputs(state.editor.project);
    toast(t('tagsSaved'));
    refreshEditor();
    loadProjects();
  } catch (e) {
    ed.savingTags = false;
    toast(errText(e.code), 'err');
    renderMeta();
  }
}

// ---------------------------------------------------------------- init
function wireEvents() {
  $('#langBtn').addEventListener('click', toggleLang);
  $('#loginBtn').addEventListener('click', () => openAuth('login'));
  $('#registerBtn').addEventListener('click', () => openAuth('register'));
  $('#logoutBtn').addEventListener('click', logout);
  $('#heroCta').addEventListener('click', () => {
    showStudio();
    setTimeout(() => $('#dropMain').focus({ preventScroll: true }), 350);
  });
  $('#brandLink').addEventListener('click', (e) => { e.preventDefault(); if (state.user) { showLanding(); window.scrollTo({ top: 0, behavior: 'smooth' }); } else goSection('top'); });
  $('#navStudio').addEventListener('click', (e) => { e.preventDefault(); showStudio(); });
  for (const a of $$('.nav a')) {
    if (a.id === 'navStudio') continue;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const id = a.getAttribute('href').slice(1);
      goSection(id);
    });
  }

  // auth modal
  $('#tabLogin').addEventListener('click', () => openAuth('login'));
  $('#tabRegister').addEventListener('click', () => openAuth('register'));
  $('#authClose').addEventListener('click', closeAuth);
  $('#authModal').addEventListener('click', (e) => { if (e.target === $('#authModal')) closeAuth(); });
  $('#authForm').addEventListener('submit', onAuthSubmit);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#authModal').classList.contains('hidden')) closeAuth();
  });

  // upload
  wireDropzone('#dropMain', '#fileInput', setMainFile, '#fileClear');
  wireDropzone('#dropRef', '#refInput', setRefFile, '#refClear');
  $('#uploadBtn').addEventListener('click', uploadProject);
  $('#refreshProjects').addEventListener('click', loadProjects);
  $('#upTitle').addEventListener('keydown', (e) => { if (e.key === 'Enter') uploadProject(); });

  // editor
  $('#editorBack').addEventListener('click', () => closeEditor(false));
  $('#edDelete').addEventListener('click', () => { if (state.editor.project) deleteProject(state.editor.project); });
  $('#renderBtn').addEventListener('click', onRenderClick);
  $('#autoBtn').addEventListener('click', onAutoClick);
  for (const btn of $$('.chart-tab')) btn.addEventListener('click', () => setChartTab(btn.dataset.chart));
  let chartResizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(chartResizeTimer);
    chartResizeTimer = setTimeout(() => {
      if (state.editor.project && !$('#editor').classList.contains('hidden')) drawChart();
    }, 150);
  });
  $('#saveTagsBtn').addEventListener('click', onSaveTags);
  $('#coverPick').addEventListener('click', () => $('#coverInput').click());
  $('#coverInput').addEventListener('change', () => {
    const f = $('#coverInput').files?.[0];
    $('#coverInput').value = '';
    if (f) onCoverPicked(f);
  });
  $('#coverRemove').addEventListener('click', onCoverRemoveClick);
  $('#dlOrig').addEventListener('click', (e) => {
    if ($('#dlOrig').classList.contains('disabled')) e.preventDefault();
  });
  for (const [sel, kind] of [['#dlNative', 'native'], ['#dlWav', 'wav'], ['#dlMp3', 'mp3']]) {
    $(sel).addEventListener('click', (e) => {
      const a = $(sel);
      if (a.classList.contains('disabled') || state.editor.downloading) { e.preventDefault(); return; }
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      downloadWithProgress(kind);
    });
  }
  wireAudio();
  wireChartSeek();
}

// Click / drag on the waveform or loudness chart to seek, like a DAW timeline.
function wireChartSeek() {
  const svg = $('#toneChart');
  if (!svg) return;
  let dragging = false;
  const seekFromEvent = (e) => {
    const geom = state.editor.chartGeom;
    if (!geom) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const vbW = svg.viewBox?.baseVal?.width || rect.width;
    const x = ((e.clientX - rect.left) / rect.width) * vbW;
    const frac = clamp((x - geom.x0) / (geom.x1 - geom.x0), 0, 1);
    const t = frac * geom.span;
    for (const a of [audio.orig, audio.master]) {
      if (a?.src) {
        try { a.currentTime = Math.min(t, Number.isFinite(a.duration) ? a.duration : t); } catch { /* ignore */ }
      }
    }
    $('#curTime').textContent = fmtDur(t);
    const seek = $('#seek');
    if (seek) seek.value = String(Math.round(frac * 1000));
    updateChartCursor();
  };
  svg.addEventListener('pointerdown', (e) => {
    if (!state.editor.chartGeom) return;
    dragging = true;
    try { svg.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    seekFromEvent(e);
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => { if (dragging) seekFromEvent(e); });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    try { svg.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}

// Embedded inside another platform (iframe, e.g. AI Music Battle's /mastering):
// the host page provides the header and authentication, so the standalone
// landing, top bar and footer are hidden and the studio opens directly.
// Embedded mode: report the document height to the host page so the iframe can grow
// to its content and the host page (not the iframe) does the scrolling.
let embedHeightRaf = 0;
function postEmbedHeight() {
  if (!EMBEDDED) return;
  cancelAnimationFrame(embedHeightRaf);
  embedHeightRaf = requestAnimationFrame(() => {
    try {
      // Body height (min-height is 0 in embedded CSS) equals the real content height,
      // so the iframe can both grow and shrink to fit it.
      const height = Math.ceil(Math.max(document.body.scrollHeight, document.body.getBoundingClientRect().height));
      window.parent.postMessage({ type: 'ml-embed-height', height }, '*');
    } catch { /* ignore */ }
  });
}

function startEmbedHeightSync() {
  if (!EMBEDDED) return;
  postEmbedHeight();
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => postEmbedHeight());
    ro.observe(document.body);
    ro.observe(document.documentElement);
  }
  window.addEventListener('resize', postEmbedHeight);
  window.addEventListener('load', postEmbedHeight);
  window.setTimeout(postEmbedHeight, 300);
}

function isEmbedded() {
  try { return window.self !== window.top; } catch { return true; }
}

async function init() {
  const embedded = isEmbedded();
  EMBEDDED = embedded;
  // Language hint from the host page (?lang=<locale>). Embedded mode always follows
  // the host language; standalone uses it only when nothing is saved yet.
  try {
    const qLang = new URLSearchParams(window.location.search).get('lang');
    if (qLang && SUPPORTED_LANGS.includes(qLang) && (embedded || !localStorage.getItem('ml_lang'))) state.lang = qLang;
  } catch { /* ignore */ }
  if (embedded) document.body.classList.add('embedded');
  if (embedded) startEmbedHeightSync();
  buildSliders();
  wireEvents();
  applyI18n();
  await loadConfig();
  applyI18n();
  try {
    const me = await api('api/auth/me');
    if (me.user) {
      setUser(me.user);
      showStudio(false);
      await loadProjects();
      return;
    }
  } catch { /* not logged in */ }
  setUser(null);
  if (embedded) {
    showStudio(false);
    loadProjects();
    return;
  }
  showLanding();
}

init();
