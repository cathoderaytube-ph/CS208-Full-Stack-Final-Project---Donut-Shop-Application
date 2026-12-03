/**
 * Comments REST API (mounted at /api/comments in app.js)
 *
 *   GET  /api/comments?page=N  -> one page of comments (newest first, 10 per page)
 *   POST /api/comments         -> validate, sanitize, store, return the saved comment
 *
 * The database connection comes from the starter's dbMiddleware as req.db
 * (a mysql2 callback connection). req.db.promise() gives the same connection
 * with a Promise API so the routes can use async/await.
 *
 * Every response is JSON. Errors always carry a friendly `error` message the
 * front end can show as-is; raw database errors are logged, never sent.
 */
const express = require('express');
const { validateComment, parsePage } = require('../lib/validation');
const { timeAgo, fullDate } = require('../lib/time');
const { createRateLimiter } = require('../lib/rateLimit');

const router = express.Router();

const PAGE_SIZE = 10;
const DUPLICATE_WINDOW_SECONDS = 60;

const MESSAGES = {
  dbDown: 'Our comment board is taking a quick coffee break. Please try again in a minute.',
  duplicate: 'Looks like that comment was already posted. No need to send it twice!',
  rateLimited: "You're posting faster than we can glaze! Please wait a moment and try again.",
  validation: 'Please fix the highlighted fields and try again.'
};

// Created once when the module loads, so they're shared by all requests.
const isRateLimited = createRateLimiter({ windowMs: 60_000, max: 5 });
// Keys of submissions currently being written. Closes the race where two
// identical requests (double-click) arrive before either has been saved.
const inFlight = new Set();

/** Shape a DB row into what the browser needs. Timestamps are formatted here, on the server. */
function toPublicComment(row, now = new Date()) {
  const created = new Date(row.created_at);
  return {
    id: Number(row.id),
    name: row.name,
    comment: row.body,
    postedAt: created.toISOString(), // machine-readable, used for <time datetime>
    postedAgo: timeAgo(created, now), // "2 hours ago"
    postedFull: fullDate(created) // "December 2, 2026 at 9:15 PM" (tooltip)
  };
}

/* ---------- GET /api/comments?page=N ---------- */
router.get('/', async function (req, res) {
  const db = req.db.promise();
  const requested = parsePage(req.query.page);

  try {
    // mysql2 returns [rows, fields]; [[first]] takes the first row.
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM comments');
    const totalCount = Number(total);
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const page = Math.min(requested, totalPages); // ?page=999 -> last page
    const offset = (page - 1) * PAGE_SIZE;

    const [rows] = await db.query(
      'SELECT id, name, body, created_at FROM comments ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?',
      [PAGE_SIZE, offset]
    );

    const now = new Date();
    return res.json({
      comments: rows.map((r) => toPublicComment(r, now)),
      page,
      totalPages,
      total: totalCount,
      pageSize: PAGE_SIZE
    });
  } catch (err) {
    console.error('[comments:list] database error:', err.code || err.message);
    return res.status(503).json({ error: MESSAGES.dbDown });
  }
});

/* ---------- POST /api/comments ---------- */
router.post('/', async function (req, res) {
  const db = req.db.promise();

  // 1. Honeypot: a hidden field real people never fill in. Bots do.
  if (req.body && typeof req.body.website === 'string' && req.body.website.trim() !== '') {
    return res.status(400).json({ error: 'Sorry, we could not accept that comment.' });
  }

  // 2. Server-side validation + sanitization (empty, whitespace-only, too long, HTML).
  //    validateComment also handles req.body being undefined (Express 5, no body sent).
  const result = validateComment(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: MESSAGES.validation, fields: result.errors });
  }
  const { name, comment } = result.value;

  // 3. Rate limit per IP (stops spam and scripted floods).
  if (isRateLimited(req.ip)) {
    return res.status(429).json({ error: MESSAGES.rateLimited });
  }

  // 4. Double-submit protection, part 1: identical request already in progress.
  const key = `${name}\u0000${comment}`;
  if (inFlight.has(key)) {
    return res.status(409).json({ error: MESSAGES.duplicate });
  }
  inFlight.add(key);

  try {
    // 5. Double-submit protection, part 2: identical comment saved in the last minute.
    const [dupes] = await db.query(
      'SELECT id FROM comments WHERE name = ? AND body = ? AND created_at > (NOW() - INTERVAL ? SECOND) LIMIT 1',
      [name, comment, DUPLICATE_WINDOW_SECONDS]
    );
    if (dupes.length > 0) {
      return res.status(409).json({ error: MESSAGES.duplicate });
    }

    // 6. Insert with a parameterized query (prevents SQL injection).
    //    created_at is filled in by the database -> the timestamp is server-generated.
    const [insert] = await db.query(
      'INSERT INTO comments (name, body) VALUES (?, ?)',
      [name, comment]
    );

    // 7. Read the row back so the response contains the real server timestamp.
    const [[row]] = await db.query(
      'SELECT id, name, body, created_at FROM comments WHERE id = ?',
      [insert.insertId]
    );

    return res.status(201).json({ comment: toPublicComment(row) });
  } catch (err) {
    console.error('[comments:create] database error:', err.code || err.message);
    return res.status(503).json({ error: MESSAGES.dbDown });
  } finally {
    inFlight.delete(key);
  }
});

module.exports = router;