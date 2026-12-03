# Demo Script (about 10 minutes)

Start: `npm start`, open http://localhost:3000. Use devtools device mode for mobile.

## 1. Brand and responsive design (2 min)
1. **Home**: hero, "Open now" badge, marquee, featured donuts, order band, latest comments, visit section.
2. Phone width: hamburger opens with Enter, **Escape** closes it and focus returns to the button.
3. **Order Online** (header): dialog opens, Tab stays inside, **Escape** closes.
4. **Menu**: type "latte" in search (result count announced); click the category tabs.
5. **Our Story**: timeline (alternating on desktop, single column on phones) and count-up stats.
6. Visit `/nope`: on-brand 404 page, no stack trace.

## 2. Keyboard only (1 min)
Reload and press Tab: "Skip to main content" → logo → nav links → Order Online → page content. Focus is always visible.

## 3. Comments: the full-stack feature (4 min)
1. Post a comment: it appears at the top with "just now" (server timestamp) and a highlight.
2. **Older →**: "Page 2 of 3", ten per page, newest first.
3. Edge cases:
   - **Whitespace only**: spaces in both fields → "blank spaces don't count" on both.
   - **10,000 characters**: in the console run `document.getElementById('comment-body').value='x'.repeat(10000)`, type one more character, submit → counter `10001 / 500` + field error.
   - **Double-click**: double-click **Post comment** → one comment saved; button shows "Posting…" then "Posted!".
   - **Server unreachable**: stop the server (Ctrl+C), click **Older** or **Post** → "We couldn't reach the Downtown Donuts server…". Restart, click **Try again**.
   - **Database down**: `sudo service mariadb stop`, reload comments → "coffee break" message, server keeps running. `sudo service mariadb start`, click **Try again**.
4. **Bypass the front end** (server validates on its own):
```bash
# whitespace-only -> 400
curl -s -X POST localhost:3000/api/comments -H 'Content-Type: application/json' -d '{"name":"  ","comment":"   "}'
# 10,000 chars -> 400 with a specific message
curl -s -X POST localhost:3000/api/comments -H 'Content-Type: application/json' \
  -d "{\"name\":\"T\",\"comment\":\"$(printf 'x%.0s' $(seq 1 10000))\"}"
# XSS attempt -> tags stripped, stored as plain text
curl -s -X POST localhost:3000/api/comments -H 'Content-Type: application/json' \
  -d '{"name":"Mallory","comment":"<img src=x onerror=alert(1)>Hi"}'
# pagination
curl -s 'localhost:3000/api/comments?page=2'
```

## 4. Trace the data flow (2 min)
README section 3: `comments.js` submit → `api.js requestJSON` → `app.js` body limit → `dbMiddleware` (`req.db`) → `routes/comments.js` POST (validation → rate limit → in-flight lock → duplicate check → INSERT → read back) → JSON 201 → `loadPage(1)` → `renderComment()` with `textContent`.

## 5. Tests (30 s)
`node --test test/validation.test.js` → 12 passing.
