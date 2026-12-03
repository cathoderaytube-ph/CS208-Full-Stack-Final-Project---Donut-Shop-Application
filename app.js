const express = require('express');
const path = require('path');
// const { dbMiddleware} = require('./bin/db');


const indexRouter = require('./routes/index');
const createError = require('http-errors');
const cookieParser = require('cookie-parser');
const logger = require('morgan');

const site = require('./data/site');
const createCommentsRouter = require('./routes/comments');

function createApp({ pool } = {}) {
  const app = express();
  const db = pool || require('./db');

  // View engine setup
  app.set('views', path.join(__dirname, 'views'));
  app.set('view engine', 'pug');
  app.disable('x-powered-by'); // don't advertise the framework

  // Body parsers with a size cap. 20 KB comfortably fits a valid comment and lets a
  // 10,000-character paste reach our validator (which gives a specific message).
  // Anything bigger is stopped here and turned into a friendly 413 below.
  app.use(express.json({ limit: '20kb' }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
  // app.use(dbMiddleware);
  app.use('/', indexRouter);
  app.use('/api/comments', createCommentsRouter(db));

  // Values every template can use
  app.locals.site = site;
  app.locals.year = new Date().getFullYear();
  app.locals.yearsServing = app.locals.year - site.founded;
  app.locals.formatPrice = (n) => `$${Number(n).toFixed(2)}`;

  // catch 404 and forward to error handler
  app.use(function(req, res, next) {
    next(createError(404));
  });

  // Central error handler. Never sends stack traces or raw error codes to the browser.
  // eslint-disable-next-line no-unused-vars
  app.use(function(err, req, res, next) {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error('[server error]', err);

    const friendly = {
      400: "We couldn't read that request. Please try again.",
      404: "We couldn't find that page.",
      413: "That's way too much text! Comments can be up to 500 characters.",
      500: 'Something went wrong on our end. Please try again shortly.'
    };
    let message = friendly[status] || friendly[500];
    if (err.type === 'entity.parse.failed') message = friendly[400];

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(status).json({ error: message });
    }
    res.status(status).render('error', { title: status === 404 ? 'Page not found' : 'Oops', status, message });
  });

  // Security headers (hand-written instead of pulling in helmet).
  // The Content-Security-Policy only allows scripts from our own origin, so even if
  // a malicious <script> slipped into a comment, the browser would refuse to run it.
  app.use(function(req, res, next) {
    res.set({
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "font-src 'self'",
        "img-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'"
      ].join('; '),
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN'
    });
    next();
  });

  if (process.env.NODE_ENV !== 'test') {
    app.use(logger('dev'));
  }

  return app;
}

module.exports = createApp;
