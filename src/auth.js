import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import {
  createUser, findUserByEmail, findUserById, createSession, getSessionUser, deleteSession,
} from './db.js';

const SESSION_COOKIE = 'ml_session';
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const expected = Buffer.from(parts[2], 'hex');
  const actual = scryptSync(password, parts[1], 64);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
    }
  }
  return out;
}

function isSecure(req) {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

export function setSessionCookie(req, res, token) {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isSecure(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req, res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
}

// ---- SSO mode (when embedded in another platform, e.g. AI Music Battle) ----
// The parent platform signs x-ml-user-id + x-ml-user-email with a shared secret
// and proxies requests here; accounts are matched/created by email.
export function ssoEnabled() {
  return Boolean(process.env.MASTERLAB_SSO_SECRET);
}

export function signSso(secret, id, email) {
  return createHmac('sha256', secret).update(`${id}\n${email}`).digest('hex');
}

function verifySso(secret, id, email, signature) {
  const expected = signSso(secret, id, email);
  const a = Buffer.from(String(signature), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function getOrCreateSsoUser(email, name) {
  const cleanEmail = String(email).trim().toLowerCase().slice(0, 190);
  let user = findUserByEmail(cleanEmail);
  if (!user) {
    const displayName = String(name || '').trim().slice(0, 60) || cleanEmail.split('@')[0];
    try {
      const newId = createUser(cleanEmail, displayName, '!sso', 'bg');
      user = findUserById(newId);
    } catch {
      user = findUserByEmail(cleanEmail);
    }
  }
  return user;
}

function headerString(value) {
  return typeof value === 'string' ? value : '';
}

export function authMiddleware(req, _res, next) {
  const secret = process.env.MASTERLAB_SSO_SECRET;
  if (secret) {
    const h = req.headers;
    const rawId = headerString(h['x-ml-user-id']);
    const rawEmail = headerString(h['x-ml-user-email']);
    const sig = headerString(h['x-ml-signature']);
    const rawName = headerString(h['x-ml-user-name']);
    let email = rawEmail;
    let name = rawName;
    try { email = decodeURIComponent(rawEmail); } catch { /* keep raw */ }
    try { name = decodeURIComponent(rawName); } catch { /* keep raw */ }
    req.sessionToken = null;
    req.user = null;
    if (rawId && email && sig && verifySso(secret, rawId, email, sig)) {
      const u = getOrCreateSsoUser(email, name);
      if (u) req.user = { id: u.id, email: u.email, name: u.name || name || email.split('@')[0], lang: u.lang || 'bg', sso: true };
    }
    return next();
  }
  const token = parseCookies(req)[SESSION_COOKIE] || null;
  req.sessionToken = token;
  req.user = token ? getSessionUser(token) : null;
  next();
}

// Anonymous access: without a logged-in user, requests act as the shared guest
// workspace (user id 0). Set MASTERLAB_GUEST=0 to require login again.
// In SSO mode a valid signed identity is required (no guest workspace).
export function requireAuth(req, res, next) {
  if (!req.user) {
    if (ssoEnabled() || process.env.MASTERLAB_GUEST === '0') return res.status(401).json({ error: 'unauthorized' });
    req.user = { id: 0, email: '', name: 'Гост', lang: 'bg', guest: true };
  }
  next();
}

function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name, lang: u.lang };
}

export function registerHandler(req, res) {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const name = String(body.name || '').trim().slice(0, 60);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 190) {
    return res.status(400).json({ error: 'invalid_email' });
  }
  if (password.length < 6 || password.length > 200) {
    return res.status(400).json({ error: 'weak_password' });
  }
  if (findUserByEmail(email)) return res.status(409).json({ error: 'email_taken' });
  let id;
  try {
    id = createUser(email, name, hashPassword(password));
  } catch {
    return res.status(409).json({ error: 'email_taken' });
  }
  const token = randomBytes(32).toString('hex');
  createSession(token, id, SESSION_TTL_MS);
  setSessionCookie(req, res, token);
  res.status(201).json({ user: publicUser(findUserById(id)) });
}

export function loginHandler(req, res) {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const user = findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  const token = randomBytes(32).toString('hex');
  createSession(token, user.id, SESSION_TTL_MS);
  setSessionCookie(req, res, token);
  res.json({ user: publicUser(user) });
}

export function logoutHandler(req, res) {
  deleteSession(parseCookies(req)[SESSION_COOKIE]);
  clearSessionCookie(req, res);
  res.json({ ok: true });
}
