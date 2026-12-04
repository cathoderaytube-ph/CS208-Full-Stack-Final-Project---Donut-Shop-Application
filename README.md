# Downtown Donuts — Website Prototype

A full-stack prototype for **Downtown Donuts**, a family-owned donut and coffee shop serving downtown since 1992.

| Page | URL | Highlights |
|---|---|---|
| Landing | `/` | Full-bleed hero, live "Open now" badge, flavor marquee, featured donuts, story teaser, order-online band, 3 newest comments (live from the API), visit + hours |
| Menu | `/menu` | Custom layout from the client PDF, sticky category tabs with scroll-spy, live search, accessible coffee price table, printable-menu download |
| Our Story | `/about` | Story, animated stats, responsive timeline, values |
| Comments | `/comments` | Full-stack guestbook: server validation and sanitization, server timestamps, pagination, friendly error handling |
| Errors | any | On-brand 404 / error page (no stack traces shown to visitors) |

Online ordering (Uber Eats, DoorDash, Grubhub) is in the header ("Order Online" dialog) on every page, plus order bands on Home and Menu. URLs are placeholders in `data/site.js`.

---

## 1. Setup (GitHub Codespaces)

```bash
# 1. Install and start MariaDB (once per Codespace) — starter script
./setup_scripts/install_db.sh

# 2. Create the comments table + 24 sample comments (3 pages)
sudo mysql -u root -p < ./setup_scripts/create_comments_table.sql     # password: 12345

# 3. Install dependencies and run
npm install
npm start            # http://localhost:3000  (forward port 3000 in Codespaces)
```

- Database settings are the starter's (`root` / `12345` / `cs208demo`) in `bin/db.js`.
- `setup_scripts/create_demo_table.sql` is the starter's original file (creates `todos`, not used by this site). Running it is optional.
- **Menu PDF:** copy the client's `downtown_donuts_menu.pdf` into `public/docs/` so the download button works.

### Tests (no database or packages needed)
```bash
node --test test/validation.test.js
```

---

## 2. Project structure

```
app.js                 Express app: security headers, request logger, body limits, routes, error handler
bin/www                Starter entry point (unchanged)
bin/db.js              Starter mysql2 connection + dbMiddleware (adds reconnect-on-error)
data/menu.js           Menu transcribed from the client PDF
data/site.js           Hours, address, phone, ordering/social links (placeholders)
lib/validation.js      Server-side validation + sanitization (source of truth)
lib/time.js            Server-side "2 hours ago" / full-date formatting
lib/rateLimit.js       Tiny in-memory per-IP rate limiter
routes/index.js        Page routes
routes/comments.js     REST API: GET/POST /api/comments (uses req.db.promise())
views/                 layout, mixins (logo, order links, hours), index, menu, about, comments, error
public/stylesheets/    reset.css, style.css — hand-written
public/javascripts/    main.js, api.js, home.js, menu.js, comments.js
public/images/         Placeholder photography + favicon
setup_scripts/         create_demo_table.sql (starter), create_comments_table.sql
test/                  validation.test.js
```

### Changes to starter files
| File | Change |
|---|---|
| `package.json` | Name/description only; dependencies and scripts unchanged |
| `bin/www` | Unchanged |
| `bin/db.js` | Added an `error` listener and a reset in the `connect` callback, so a database outage doesn't crash Node and the next request reconnects |
| `app.js` | Rewritten for the site; still uses `dbMiddleware` and `module.exports = app` |
| `views/error.pug` | Same structure and variables (`message`, `error.status`) but on-brand and **without the stack trace** |
| `views/layout.pug`, `index.pug` | Replaced with the Downtown Donuts design |

---

## 3. Comments data flow: from clicking "Submit" to the comment appearing

1. **Click.** The `submit` handler in `public/javascripts/comments.js` calls `preventDefault()`.
2. **Double-submit guard.** If a request is in flight, or the 2-second post-success cooldown is active, the click is ignored.
3. **Client checks** (fast feedback only): empty or whitespace-only input, over the 50/500 limit. Errors appear next to the field (`aria-invalid` + linked message).
4. **Send.** Button disabled with spinner ("Posting…"). `DD.requestJSON()` (`api.js`) sends `POST /api/comments` with JSON `{ name, comment, website }` and an 8-second timeout.
5. **Express** (`app.js`): security headers, then `express.json({ limit: '20kb' })`. Too big → friendly 413; malformed JSON → friendly 400.
6. **`dbMiddleware`** (`bin/db.js`) attaches the mysql2 connection as `req.db`.
7. **Router** (`routes/comments.js`):
   1. Honeypot field filled → 400.
   2. `validateComment()` checks types, rejects empty/whitespace-only text, **sanitizes** (strips HTML tags, control and zero-width characters), then checks length (50/500). Failures → 400 with per-field messages.
   3. Rate limit (10 posts/minute per IP) → 429.
   4. In-flight lock on `name+comment` (two identical requests at once) → 409.
   5. Duplicate check: same name and text saved in the last 60 seconds → 409.
   6. **Parameterized** `INSERT` via `req.db.promise()` (prevents SQL injection). `created_at` is set by the database → **server-generated timestamp**.
   7. Row read back; `toPublicComment()` adds `postedAt`, `postedAgo` ("just now"), `postedFull`. Response: 201.
   8. Any database error is logged on the server; the browser gets a friendly 503.
8. **Response handling.** Form reset, success message announced (`role="status"`), then `GET /api/comments?page=1`.
9. **Render.** 10 newest comments + `page`, `totalPages`, `total`. Built with `createElement` + `textContent`, so user text is never parsed as HTML. The new comment is highlighted; pager shows "Page 1 of N".

**XSS defense in depth:** server strips tags → rendered with `textContent` (and Pug escapes by default) → Content-Security-Policy `script-src 'self'` blocks injected inline scripts.

---

## 4. Error states and edge cases

| Scenario | What happens | Where |
|---|---|---|
| **Server unreachable** | "We couldn't reach the Downtown Donuts server…" in the form and the list (with **Try again**). 8-second timeout. Home page teaser shows a friendly note. | `api.js`, `comments.js`, `home.js` |
| **Database down** | API returns 503 "Our comment board is taking a quick coffee break…". Node keeps running; **Try again** works once MariaDB is back (no restart needed). | `routes/comments.js`, `bin/db.js` |
| **Whitespace-only** | Blocked in the browser ("blank spaces don't count") and again on the server (400). Tabs, newlines and zero-width characters count as blank. | `comments.js`, `lib/validation.js` |
| **10,000 characters** | Not truncated: counter shows `10000 / 500` highlighted + field error. Sent directly → 400 with a specific message. Over 20 KB → friendly 413. | `comments.js`, `lib/validation.js`, `app.js` |
| **Rapid double-click** | Client: button disabled while sending, `submitting` flag, 2-second cooldown. Server: in-flight lock + 60-second duplicate check → 409. Exactly one row saved. | `comments.js`, `routes/comments.js` |
| HTML/script in a comment | Tags stripped; text like `I <3 donuts` kept and displayed safely; HTML-only input rejected. | `lib/validation.js` |
| Spam / flooding | Hidden honeypot + 10 posts/minute per IP (429, friendly message). | `routes/comments.js` |
| Bad `?page=` | `abc`/`-2` → page 1; `999` → last page. | `lib/validation.js`, `routes/comments.js` |
| Unknown URL / server error | On-brand error page, no stack trace (full error logged in the terminal). | `app.js`, `views/error.pug` |
| JavaScript disabled | Nav links still shown; "Order online" falls back to the `#order` section; Comments page shows a `<noscript>` note. | `layout.pug`, `style.css` |

---

## 5. Accessibility

- **Semantic HTML:** `header`, labelled `nav`, `main`, `section` with `aria-labelledby`, `article`, `aside`, `footer`, `address`, `dl` for hours, `table` with `caption` and `scope`.
- **Keyboard:** skip link; native links and buttons only. Mobile menu: Enter/Space opens, **Escape** closes and returns focus. Order dialog: native `<dialog>` (focus trap + **Escape**), focus returns to the trigger. **Escape** clears the menu search. Visible focus rings everywhere (green on light, saffron on dark).
- **Forms:** every input has a `<label for>`; hints and errors linked with `aria-describedby`; `aria-invalid` on errors; errors use text + icon, not color alone. Live regions announce the counter, search results, page status and messages.
- **Images:** descriptive `alt` text; decorative SVGs are `aria-hidden`.
- **Contrast:** black on Seasalt 19.6:1, Seasalt on Dark Green 14.5:1, Dark Green on Saffron 9.7:1 (all pass WCAG AA). Cool Gray is decoration only.
- **Motion:** `prefers-reduced-motion` turns off marquee, reveal, zoom and pulse animations.

---

## 6. Brand guideline compliance

- Palette only: Dark Green `#10291D`, Saffron `#F7C64A`, Seasalt `#F7F7F7`, Cool Gray. No black backgrounds.
- **Italianno** only for the "Downtown Donuts" name; **Montserrat Regular** everywhere else (no bold weights). Italic only for quotes and notes.
- Saffron for dividing lines, decoration, and the logo on dark backgrounds.
- **Deliberate exception:** text on Saffron is Dark Green, because Seasalt on Saffron is only 1.5:1 contrast.
- **To confirm with the client:** (a) the guide lists Cool Gray as `#F7C64A` (same as Saffron); the prototype uses `#7F7E99`, estimated from the swatch. (b) The logo is a vector recreation in `views/mixins.pug`; replace with the official files.

See **docs/CITATIONS.md** for external resources and **docs/DEMO_SCRIPT.md** for a step-by-step demo.
