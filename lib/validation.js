/**
 * Server-side validation + sanitization for customer comments
 *
 * The browser also validates, but the browser can be bypassed (curl, devtools),
 * so THIS module is the source of truth. Every POST /api/comments goes through
 * validateComment() before anything touches the database
 */

const LIMITS = Object.freeze({
  name: 50,    // matches VARCHAR(50) in setup_scripts/create_comments_table.sql
  comment: 500 // matches VARCHAR(500)
});

// Anything this long is rejected before we run any regex on it (cheap guard).
const HARD_CAP = 5000;

// Control characters except tab (\x09), newline (\x0A) and carriage return (\x0D).
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
// Zero-width / invisible characters people use to fake "non-empty" input.
const INVISIBLE_CHARS = /[\u200B-\u200D\u2060\uFEFF]/g;
// Anything that looks like an HTML tag: <script>, </b>, <img src=x onerror=...>
const HTML_TAGS = /<\/?[a-z!][^>]*>/gi;

/** Count characters the way MySQL's utf8mb4 VARCHAR does (code points, not UTF-16 units). */
function charLength(str) {
  return [...str].length;
}

/**
 * Sanitize free text.
 *  1. strip HTML tags        -> prevents stored XSS if this text is ever rendered as HTML
 *  2. strip control / zero-width characters
 *  3. normalize line endings and squash runs of blank lines
 *  4. trim
 * Output is still escaped again when rendered (textContent on the client),
 * so this is defense in depth, not the only line of defense.
 */
function sanitizeText(value, { singleLine = false } = {}) {
  let s = value.normalize('NFC');
  s = s.replace(HTML_TAGS, '');
  s = s.replace(CONTROL_CHARS, '').replace(INVISIBLE_CHARS, '');
  s = s.replace(/\r\n?/g, '\n');
  if (singleLine) {
    s = s.replace(/\s+/g, ' ');
  } else {
    s = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  }
  return s.trim();
}

/** Validate one field. Returns { value } or { error } with a customer-friendly message. */
function validateField(raw, { label, max, singleLine }) {
  if (raw === undefined || raw === null) {
    return { error: `Please enter your ${label}.` };
  }
  if (typeof raw !== 'string') {
    return { error: `Your ${label} must be text.` };
  }
  if (raw.length > HARD_CAP) {
    return { error: `Your ${label} is way too long. Please keep it to ${max} characters or fewer.` };
  }
  if (raw.trim().length === 0) {
    return { error: `Please enter your ${label} (blank spaces don't count).` };
  }

  const value = sanitizeText(raw, { singleLine });

  if (value.length === 0) {
    return { error: `Your ${label} can't be only HTML or hidden characters. Please write some text.` };
  }
  if (charLength(value) > max) {
    return { error: `Your ${label} is ${charLength(value)} characters. Please keep it to ${max} or fewer.` };
  }
  return { value };
}

/**
 * Validate the whole request body.
 * @returns {{ ok: true, value: {name, comment} } | { ok: false, errors: {name?, comment?} }}
 */
function validateComment(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = {};

  const name = validateField(input.name, { label: 'name', max: LIMITS.name, singleLine: true });
  const comment = validateField(input.comment, { label: 'comment', max: LIMITS.comment, singleLine: false });

  if (name.error) errors.name = name.error;
  if (comment.error) errors.comment = comment.error;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name: name.value, comment: comment.value } };
}

/** Parse ?page= safely: non-numbers, negatives, decimals -> 1. */
function parsePage(raw) {
  const n = Number.parseInt(raw, 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

module.exports = { LIMITS, HARD_CAP, sanitizeText, validateComment, parsePage, charLength };
