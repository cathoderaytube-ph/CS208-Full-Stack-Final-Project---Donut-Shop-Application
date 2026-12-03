# External Resources & Citations

## Starter code and client materials
- **CS208 full-stack starter** — Shane Panter, https://github.com/shanep/CS208-full-stack. Structure and files kept: `bin/www`, `bin/db.js` (`dbMiddleware`), `app.js`, `routes/`, `views/` (`layout`, `index`, `error`), `public/`, `setup_scripts/create_demo_table.sql`, `package.json` dependencies.
- **Downtown Donuts Brand Guidelines** (`BrandGuidelines.pdf`) — client-provided: palette, typography, logo usage.
- **Downtown Donuts menu** (`downtown_donuts_menu.pdf`) — client-provided: items, prices, hours, contact details, catering info (transcribed into `data/menu.js` and `data/site.js`).

## Packages (same as the starter's package.json)
| Package | Use |
|---|---|
| express | Web framework, routing, JSON/urlencoded body parsing, static files |
| pug | HTML templates |
| mysql2 | MySQL/MariaDB driver (callback connection + `.promise()` wrapper) |
| http-errors | 404 errors |
| nodemon (dev) | Restarts the server on file changes |

No CSS frameworks and no front-end JavaScript libraries.

## Fonts
- **Montserrat** and **Italianno**, loaded from Google Fonts (https://fonts.google.com), both under the SIL Open Font License 1.1.

## Images
- `public/images/hero-donuts`, `storefront`, `baker-twists`, `barista` (`.jpg` and `-sm.jpg`) were **generated with Microsoft Copilot** as placeholder photography, to be replaced with real photos before launch.
- Logo mark, donut icons and favicon are hand-written SVG, recreated from the brand guide.

## References consulted (no code copied verbatim)
- Josh W. Comeau, "A Modern CSS Reset" — https://www.joshwcomeau.com/css/custom-css-reset/
- MDN Web Docs — `<dialog>`, `fetch`/`AbortController`, `IntersectionObserver`, `prefers-reduced-motion`, Content-Security-Policy — https://developer.mozilla.org/
- Express 5 documentation — error handling, `express.json`, `express.static`, migration guide — https://expressjs.com/
- mysql2 documentation — promise wrapper, `query()` result format — https://sidorares.github.io/node-mysql2/docs
- W3C WAI — WCAG 2.2 Quick Reference, ARIA Authoring Practices (disclosure navigation, modal dialog) — https://www.w3.org/WAI/
- Pug documentation — mixins, includes, template inheritance — https://pugjs.org/
