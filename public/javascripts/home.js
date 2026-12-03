/**
 * home.js – shows the 3 newest comments on the landing page
 * Uses the same GET /api/comments endpoint as the comments page
 * If the API is unavailable the section shows a friendly fallback instead of breaking
 */
(function () {
  'use strict';
  const list = document.querySelector('[data-latest-comments]');
  if (!list || !window.DD) return;

  function card(c) {
    const li = document.createElement('li');
    li.className = 'quote-card';
    const text = document.createElement('p');
    text.className = 'quote-card__text';
    // Trim long comments for the teaser; textContent means no HTML is ever interpreted.
    text.textContent = c.comment.length > 180 ? c.comment.slice(0, 177).trimEnd() + '…' : c.comment;
    const who = document.createElement('p');
    who.className = 'quote-card__who';
    const time = document.createElement('time');
    time.dateTime = c.postedAt;
    time.title = c.postedFull;
    time.textContent = c.postedAgo;
    who.append(`${c.name} · `, time);
    li.append(text, who);
    return li;
  }

  function message(text) {
    const li = document.createElement('li');
    li.className = 'quote-card quote-card--empty';
    li.textContent = text;
    list.replaceChildren(li);
  }

  window.DD.requestJSON('/api/comments?page=1')
    .then((data) => {
      const latest = data.comments.slice(0, 3);
      if (latest.length === 0) {
        message('No comments yet. Be the first to say hello!');
        return;
      }
      list.replaceChildren(...latest.map(card));
    })
    .catch(() => {
      message('Our guestbook is taking a short break. Check back soon!');
    });
})();
