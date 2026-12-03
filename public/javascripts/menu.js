/**
 * menu.js – menu page extras
 *  1. Live search: filters items as you type and announces the result count.
 *  2. Scroll-spy: highlights the category tab for the section in view.
 */
(function () {
  'use strict';

  /* ---------- 1. Live search ---------- */
  const form = document.querySelector('[data-menu-search]');
  const input = document.getElementById('menu-filter');
  const status = document.getElementById('menu-filter-status');
  const empty = document.querySelector('[data-menu-empty]');
  const items = Array.from(document.querySelectorAll('[data-menu-item]'));
  const sections = Array.from(document.querySelectorAll('[data-menu-section]'));

  function applyFilter() {
    const q = input.value.trim().toLowerCase();
    let shown = 0;

    items.forEach((el) => {
      const match = q === '' || el.dataset.menuItem.includes(q);
      el.hidden = !match;
      if (match) shown += 1;
    });

    // Hide a whole section if none of its items match.
    sections.forEach((section) => {
      const anyVisible = Array.from(section.querySelectorAll('[data-menu-item]')).some((el) => !el.hidden);
      section.hidden = q !== '' && !anyVisible;
    });

    empty.hidden = shown !== 0;
    status.textContent = q === '' ? '' : `${shown} item${shown === 1 ? '' : 's'} found`;
  }

  if (form && input) {
    let debounce;
    input.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(applyFilter, 120);
    });
    form.addEventListener('submit', (e) => e.preventDefault()); // Enter shouldn't reload
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        input.value = '';
        applyFilter();
      }
    });
  }

  /* ---------- 2. Scroll-spy for category tabs ---------- */
  const tabs = Array.from(document.querySelectorAll('.menu-tabs__link'));
  if (!('IntersectionObserver' in window) || tabs.length === 0) return;

  function setActive(id) {
    tabs.forEach((tab) => {
      const active = tab.getAttribute('href') === `#${id}`;
      tab.classList.toggle('is-active', active);
      if (active) {
        tab.setAttribute('aria-current', 'true');
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else {
        tab.removeAttribute('aria-current');
      }
    });
  }

  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: '-45% 0px -50% 0px' } // a thin band in the middle of the viewport
  );
  sections.forEach((s) => spy.observe(s));
})();
