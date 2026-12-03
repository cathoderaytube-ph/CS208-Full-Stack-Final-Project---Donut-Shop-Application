/**
 * main.js – site-wide behavior (loaded on every page, vanilla JS, no libraries)
 *  1. Mobile navigation toggle (Enter/Space to open, Escape to close)
 *  2. "Order online" dialog (native <dialog>: focus trap + Escape built in)
 *  3. "Open now / Closed" badge from the shop hours
 *  4. Scroll-reveal + count-up animations (skipped for prefers-reduced-motion)
 */
(function () {
  'use strict';

  // Lets CSS know JS is running (mobile nav + reveal animations depend on it).
  document.documentElement.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Mobile navigation ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.visually-hidden').textContent = open ? 'Close main menu' : 'Open main menu';
    nav.classList.toggle('is-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      setNav(open);
      if (open) {
        const first = nav.querySelector('a');
        if (first) first.focus();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setNav(false);
        toggle.focus(); // return focus to the button that opened it
      }
    });

    // Close when a click lands outside the open menu.
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        setNav(false);
      }
    });

    // Reset if the window grows to desktop width while the menu is open.
    window.matchMedia('(min-width: 900px)').addEventListener('change', () => setNav(false));
  }

  /* ---------- 2. Order online dialog ---------- */
  const dialog = document.getElementById('order-dialog');
  let lastTrigger = null;

  if (dialog && typeof dialog.showModal === 'function') {
    document.querySelectorAll('[data-order-open]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault(); // without JS the link falls back to the #order section
        lastTrigger = trigger;
        setNav(false);
        dialog.showModal();
      });
    });

    dialog.querySelector('[data-order-close]').addEventListener('click', () => dialog.close());

    // Click on the dark backdrop closes it.
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    // Escape closes natively; either way, put focus back where the user was.
    dialog.addEventListener('close', () => {
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* ---------- 3. Open now badge ---------- */
  function toMinutes(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function formatTime(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 === 0 ? 12 : h % 12;
    return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`;
  }

  function openStatus(hours, now) {
    const day = now.getDay();
    const mins = now.getHours() * 60 + now.getMinutes();
    const today = hours.find((h) => h.days.includes(day));

    if (today && mins >= toMinutes(today.open) && mins < toMinutes(today.close)) {
      return { open: true, text: `Open now · until ${formatTime(today.close)}` };
    }
    if (today && mins < toMinutes(today.open)) {
      return { open: false, text: `Closed · opens today at ${formatTime(today.open)}` };
    }
    const tomorrow = hours.find((h) => h.days.includes((day + 1) % 7));
    return { open: false, text: tomorrow ? `Closed · opens tomorrow at ${formatTime(tomorrow.open)}` : 'Closed' };
  }

  let hours = [];
  try {
    hours = JSON.parse(document.body.dataset.hours || '[]');
  } catch (err) {
    hours = [];
  }

  function renderOpenStatus() {
    if (!hours.length) return;
    const status = openStatus(hours, new Date());
    document.querySelectorAll('[data-open-status]').forEach((el) => {
      el.classList.toggle('is-open', status.open);
      el.querySelector('.open-status__text').textContent = status.text;
      el.hidden = false;
    });
  }
  renderOpenStatus();
  setInterval(renderOpenStatus, 60 * 1000);

  /* ---------- 4. Scroll reveal + count-up ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  const counters = document.querySelectorAll('[data-count-to]');

  function countUp(el) {
    const target = Number(el.dataset.countTo);
    if (!Number.isFinite(target)) return;
    const duration = 1400;
    const start = performance.now();
    function frame(t) {
      const progress = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return; // counters keep their server-rendered final values
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        if (entry.target.matches('[data-count-to]')) countUp(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
  );

  revealEls.forEach((el) => observer.observe(el));
  counters.forEach((el) => observer.observe(el));
})();
