// Multipart filenames arrive as raw UTF-8 bytes decoded as Latin-1 (busboy default),
// which turns Cyrillic (and other non-Latin) names into mojibake like "Ð¡ÑÑÑÐµÑÐ¾.wav".
// This repairs such names; strings that are already proper Unicode are returned as-is.
export function fixOriginalName(name) {
  const s = String(name ?? '');
  if (!s) return s;
  // Any character above U+00FF means the string already contains real Unicode.
  let hasHigh = false;
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 0xff) { hasHigh = true; break; }
  }
  if (hasHigh) return s;
  // Pure ASCII is never mojibake.
  if (!/[\u0080-\u00ff]/.test(s)) return s;
  const decoded = Buffer.from(s, 'latin1').toString('utf8');
  if (decoded.includes('\ufffd')) return s;
  // Require that decoding actually changed something and produced valid text.
  return decoded === s ? s : decoded;
}
