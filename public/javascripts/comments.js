/**
 * comments.js – Customer Comments page (front end of the full-stack feature)
 *
 * DATA FLOW (submit):
 *  1. User clicks "Post comment" -> submit event (we preventDefault).
 *  2. Guard: if a request is already in flight, ignore the click (double-click protection).
 *  3. Quick client-side checks (empty / whitespace-only / too long) for instant feedback.
 *  4. Button disabled + spinner, POST JSON to /api/comments.
 *  5. Server validates + sanitizes, inserts with a server timestamp, returns 201 + the saved comment.
 *  6. We reload page 1 (newest first), highlight the new comment, and announce success.
 *  Any failure is turned into a friendly message by DD.requestJSON (api.js).
 */
(function () {
  'use strict';

  const form = document.getElementById('comment-form');
  if (!form || !window.DD) return;

  const { requestJSON } = window.DD;

  // ----- Elements -----
  const nameInput = document.getElementById('comment-name');
  const bodyInput = document.getElementById('comment-body');
  const honeypot = document.getElementById('comment-website');
  const counter = document.getElementById('comment-count');
  const submitBtn = form.querySelector('[data-submit]');
  const submitText = submitBtn.querySelector('.btn__text');
  const formAlert = form.querySelector('[data-form-alert]');
  const formSuccess = form.querySelector('[data-form-success]');

  const region = document.querySelector('[data-comment-region]');
  const list = document.querySelector('[data-comment-list]');
  const totalEl = document.querySelector('[data-comment-total]');
  const listAlert = document.querySelector('[data-list-alert]');
  const listAlertText = document.querySelector('[data-list-alert-text]');
  const retryBtn = document.querySelector('[data-retry]');
  const pager = document.querySelector('[data-pagination]');
  const prevBtn = document.querySelector('[data-page-prev]');
  const nextBtn = document.querySelector('[data-page-next]');
  const pageStatus = document.querySelector('[data-page-status]');

  const LIMITS = {
    name: Number(form.dataset.nameMax) || 50,
    comment: Number(form.dataset.commentMax) || 500
  };

  const COOLDOWN_MS = 2000;
  const state = {
    page: 1,
    totalPages: 1,
    loading: false,
    submitting: false,
    cooldownUntil: 0 // brief lock after a successful post so stray extra clicks do nothing
  };

  /* =========================================================
     Reading comments (GET /api/comments?page=N)
     ========================================================= */

  function renderComment(c, isNew) {
    // Built with createElement + textContent: user text is NEVER parsed as HTML.
    const li = document.createElement('li');
    li.className = 'comment' + (isNew ? ' is-new' : '');
    li.id = `comment-${c.id}`;

    const avatar = document.createElement('span');
    avatar.className = 'comment__avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = Array.from(c.name)[0] || '?';

    const article = document.createElement('article');
    article.className = 'comment__main';
    article.setAttribute('aria-label', `Comment by ${c.name}`);

    const meta = document.createElement('header');
    meta.className = 'comment__meta';

    const name = document.createElement('h3');
    name.className = 'comment__name';
    name.textContent = c.name;

    const time = document.createElement('time');
    time.className = 'comment__time';
    time.dateTime = c.postedAt; // server timestamp (ISO 8601)
    time.title = c.postedFull;
    time.textContent = c.postedAgo; // server-formatted "2 hours ago"

    const body = document.createElement('p');
    body.className = 'comment__body';
    body.textContent = c.comment;

    meta.append(name, time);
    article.append(meta, body);
    li.append(avatar, article);
    return li;
  }

  function renderPage(data, newId) {
    state.page = data.page;
    state.totalPages = data.totalPages;

    if (data.comments.length === 0) {
      const li = document.createElement('li');
      li.className = 'comment-empty';
      li.textContent = 'No comments yet. Be the first to share something sweet!';
      list.replaceChildren(li);
    } else {
      list.replaceChildren(...data.comments.map((c) => renderComment(c, c.id === newId)));
    }

    totalEl.textContent = `${data.total} comment${data.total === 1 ? '' : 's'}`;

    // Pagination controls: only shown when there is more than one page.
    pager.hidden = data.totalPages <= 1;
    pageStatus.textContent = `Page ${data.page} of ${data.totalPages}`;
    prevBtn.disabled = data.page <= 1;
    nextBtn.disabled = data.page >= data.totalPages;
  }

  function showListError(message) {
    listAlertText.textContent = message;
    listAlert.hidden = false;
    listAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); // make sure it's seen
    // If nothing has loaded yet, clear the skeletons so the page doesn't look stuck.
    if (list.querySelector('.comment--skeleton')) list.replaceChildren();
  }

  async function loadPage(page, { newId = null, focusList = false } = {}) {
    if (state.loading) return;
    state.loading = true;
    region.setAttribute('aria-busy', 'true');
    region.classList.add('is-loading');
    prevBtn.disabled = true;
    nextBtn.disabled = true;

    try {
      const data = await requestJSON(`/api/comments?page=${encodeURIComponent(page)}`);
      listAlert.hidden = true;
      renderPage(data, newId);
      if (focusList) {
        // Move keyboard/screen-reader focus to the new page of results.
        list.setAttribute('tabindex', '-1');
        list.focus({ preventScroll: true });
        region.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      showListError(err.message);
      prevBtn.disabled = state.page <= 1;
      nextBtn.disabled = state.page >= state.totalPages;
    } finally {
      state.loading = false;
      region.setAttribute('aria-busy', 'false');
      region.classList.remove('is-loading');
    }
  }

  prevBtn.addEventListener('click', () => loadPage(state.page - 1, { focusList: true }));
  nextBtn.addEventListener('click', () => loadPage(state.page + 1, { focusList: true }));
  retryBtn.addEventListener('click', () => loadPage(state.page));

  /* =========================================================
     Posting a comment (POST /api/comments)
     ========================================================= */

  const charCount = (s) => Array.from(s).length; // count emoji as 1, like the server

  function updateCounter() {
    const n = charCount(bodyInput.value);
    counter.textContent = `${n} / ${LIMITS.comment}`;
    counter.classList.toggle('is-near', n >= LIMITS.comment * 0.9 && n <= LIMITS.comment);
    counter.classList.toggle('is-over', n > LIMITS.comment);
  }
  bodyInput.addEventListener('input', updateCounter);

  function setFieldError(field, message) {
    const input = field === 'name' ? nameInput : bodyInput;
    const slot = form.querySelector(`[data-error-for="${field}"]`);
    slot.textContent = message || '';
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function clearMessages() {
    setFieldError('name', '');
    setFieldError('comment', '');
    formAlert.hidden = true;
    formAlert.textContent = '';
    formSuccess.hidden = true;
  }

  // Clear a field's error as soon as the user starts fixing it.
  nameInput.addEventListener('input', () => setFieldError('name', ''));
  bodyInput.addEventListener('input', () => setFieldError('comment', ''));

  /** Same rules as the server, for instant feedback. The server still re-checks everything. */
  function clientValidate(name, comment) {
    const errors = {};
    if (name.trim() === '') errors.name = "Please enter your name (blank spaces don't count).";
    else if (charCount(name.trim()) > LIMITS.name) errors.name = `Please keep your name to ${LIMITS.name} characters or fewer.`;

    if (comment.trim() === '') errors.comment = "Please enter your comment (blank spaces don't count).";
    else if (charCount(comment.trim()) > LIMITS.comment) errors.comment = `Please keep your comment to ${LIMITS.comment} characters or fewer.`;
    return errors;
  }

  function setSubmitting(on) {
    state.submitting = on;
    submitBtn.disabled = on;
    submitBtn.classList.toggle('is-loading', on);
    submitBtn.setAttribute('aria-busy', String(on));
    submitText.textContent = on ? 'Posting…' : 'Post comment';
  }

  function startCooldown() {
    state.cooldownUntil = Date.now() + COOLDOWN_MS;
    submitBtn.disabled = true;
    submitText.textContent = 'Posted!';
    setTimeout(() => {
      submitBtn.disabled = false;
      submitText.textContent = 'Post comment';
    }, COOLDOWN_MS);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Double-click / double-Enter guard: ignore while a request is in flight,
    // and for a moment after success (so a late extra click doesn't hit the reset form).
    if (state.submitting || Date.now() < state.cooldownUntil) return;

    clearMessages();

    const payload = {
      name: nameInput.value,
      comment: bodyInput.value,
      website: honeypot.value // honeypot (should be empty)
    };

    const errors = clientValidate(payload.name, payload.comment);
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([field, msg]) => setFieldError(field, msg));
      (errors.name ? nameInput : bodyInput).focus();
      return;
    }

    setSubmitting(true);
    let posted = false;
    try {
      const data = await requestJSON('/api/comments', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      posted = true;
      form.reset();
      updateCounter();
      formSuccess.textContent = 'Thanks! Your comment is posted.';
      formSuccess.hidden = false;
      formSuccess.focus(); // announce via role="status" and keep keyboard users oriented

      await loadPage(1, { newId: data.comment.id });
    } catch (err) {
      if (err.fields) {
        // Server-side validation failed: show messages next to each field.
        Object.entries(err.fields).forEach(([field, msg]) => setFieldError(field, msg));
        (err.fields.name ? nameInput : bodyInput).focus();
      }
      // General message (validation summary, duplicate, rate limit, server down, offline...).
      formAlert.textContent = err.message;
      formAlert.hidden = false;
      if (!err.fields) formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } finally {
      setSubmitting(false);
      if (posted) startCooldown();
    }
  });

  // Initial load.
  updateCounter();
  loadPage(1);
})();
