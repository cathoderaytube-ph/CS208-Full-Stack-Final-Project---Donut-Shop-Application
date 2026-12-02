/* =========================================================
   Downtown Donuts - front-end script (vanilla JS)
   - Hash-based page routing (Home / Menu / About / Comments)
   - Accessible mobile navigation (Enter / Escape support)
   - Menu category filter
   - Comments: fetch, post, pagination, error handling
   ========================================================= */

"use strict";

/* ---------- Config ---------- */
const API_URL = "/api/comments";   // back-end endpoint (Express route)
const PAGE_SIZE = 10;               // comments per page
const MAX_NAME = 50;                // must match server-side limits
const MAX_MESSAGE = 500;
const REQUEST_TIMEOUT_MS = 8000;

const PAGES = ["home", "menu", "about", "comments"];
const PAGE_TITLES = {
  home: "Downtown Donuts | Fresh Donuts & Coffee Since 1992",
  menu: "Menu | Downtown Donuts",
  about: "About Us | Downtown Donuts",
  comments: "Customer Comments | Downtown Donuts",
};

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initComments();
  initMenuFilter();
  initReveal();
  initRouter();
  document.getElementById("year").textContent = new Date().getFullYear();
});

/* =========================================================
   1. Mobile navigation
   ========================================================= */
function initNavigation() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primaryNav");
  const toggleLabel = toggle.querySelector(".visually-hidden");

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    toggleLabel.textContent = open ? "Close menu" : "Open menu";
  }

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    setOpen(open);
    if (open) nav.querySelector("a").focus();
  });

  // Escape closes the menu and returns focus to the toggle button
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Close after choosing a link
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  // Close if the user clicks outside the open menu
  document.addEventListener("click", (event) => {
    if (nav.classList.contains("is-open") && !event.target.closest(".site-header")) {
      setOpen(false);
    }
  });

  // Reset when resizing up to desktop
  window.matchMedia("(min-width: 721px)").addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}

/* =========================================================
   2. Hash router
   #home, #menu, #about, #comments -> show that page
   any other #id (e.g. #order)     -> show the page that
                                      contains it, then scroll
   ========================================================= */
function initRouter() {
  window.addEventListener("hashchange", () => route(true));

  // Clicking a link to the hash we're already on doesn't fire hashchange,
  // so re-run the router manually (e.g. "Order Online" clicked twice)
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.getAttribute("href") === window.location.hash) {
      event.preventDefault();
      route(true);
    }
  });

  route(false);
}

function route(moveFocus) {
  const hash = decodeURIComponent(window.location.hash.slice(1)) || "home";
  let pageName = hash;
  let target = null;

  if (!PAGES.includes(hash)) {
    target = document.getElementById(hash);
    const parentPage = target ? target.closest(".page") : null;
    pageName = parentPage ? parentPage.dataset.page : "home";
  }

  showPage(pageName);

  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    window.scrollTo({ top: 0 });
    if (moveFocus) document.getElementById("main").focus({ preventScroll: true });
  }
}

function showPage(name) {
  document.querySelectorAll(".page").forEach((page) => {
    page.hidden = page.dataset.page !== name;
  });

  // Mark the current link for screen readers + styling
  document.querySelectorAll(".primary-nav a[data-route], .site-footer a[data-route]").forEach((link) => {
    const isCurrent = link.getAttribute("href") === `#${name}`;
    if (isCurrent) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  document.title = PAGE_TITLES[name] || PAGE_TITLES.home;

  if (name === "comments") loadComments(currentPage);
}

/* =========================================================
   3. Menu filter
   ========================================================= */
function initMenuFilter() {
  const chips = document.querySelectorAll(".chip");
  const items = document.querySelectorAll(".menu-item");

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.dataset.filter;

      chips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", String(active));
      });

      items.forEach((item) => {
        const show = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("is-hidden", !show);
      });
    });
  });
}

/* =========================================================
   4. Scroll reveal animation
   ========================================================= */
function initReveal() {
  const elements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  elements.forEach((el) => observer.observe(el));
}

/* =========================================================
   5. Comments
   ========================================================= */
let currentPage = 1;
let totalPages = 1;
let isSubmitting = false;   // guards against double-click submits
let isLoading = false;

const els = {};

function initComments() {
  els.form = document.getElementById("commentForm");
  els.name = document.getElementById("commentName");
  els.message = document.getElementById("commentMessage");
  els.nameError = document.getElementById("nameError");
  els.messageError = document.getElementById("messageError");
  els.count = document.getElementById("messageCount");
  els.submit = document.getElementById("commentSubmit");
  els.formStatus = document.getElementById("formStatus");
  els.list = document.getElementById("commentList");
  els.listStatus = document.getElementById("listStatus");
  els.pagination = document.getElementById("pagination");
  els.pageInfo = document.getElementById("pageInfo");
  els.prev = document.getElementById("prevPage");
  els.next = document.getElementById("nextPage");

  els.message.addEventListener("input", updateCharCount);
  els.name.addEventListener("input", () => clearFieldError(els.name, els.nameError));
  els.message.addEventListener("input", () => clearFieldError(els.message, els.messageError));
  els.form.addEventListener("submit", handleSubmit);

  els.prev.addEventListener("click", () => {
    if (currentPage > 1) loadComments(currentPage - 1, true);
  });
  els.next.addEventListener("click", () => {
    if (currentPage < totalPages) loadComments(currentPage + 1, true);
  });

  updateCharCount();
}

/* ---------- Fetch helper with timeout + friendly errors ---------- */
async function apiRequest(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    // Network failure, server down, or timeout
    throw new Error("We couldn't reach the server. Please check your connection and try again in a moment.");
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Response was not JSON (e.g. an HTML error page)
  }

  if (!response.ok) {
    // Use the server's validation message when provided; never show raw codes/stack traces
    const friendly =
      (data && typeof data.error === "string" && data.error) ||
      (response.status >= 500
        ? "Something went wrong on our end. Please try again later."
        : "That request couldn't be completed. Please check your input and try again.");
    const error = new Error(friendly);
    error.field = data && data.field;
    throw error;
  }

  return data;
}

/* ---------- Load + render ---------- */
async function loadComments(page = 1, focusList = false) {
  if (isLoading) return;
  isLoading = true;

  setListStatus("Loading comments…");
  els.prev.disabled = true;
  els.next.disabled = true;

  try {
    const data = await apiRequest(`${API_URL}?page=${page}&limit=${PAGE_SIZE}`);
    const comments = Array.isArray(data && data.comments) ? data.comments : [];

    currentPage = Number(data.page) || page;
    totalPages = Math.max(1, Number(data.totalPages) || 1);

    renderComments(comments);
    renderPagination();

    setListStatus(comments.length === 0 ? "No comments yet. Be the first to share!" : "");
    if (focusList) document.getElementById("listTitle").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    els.list.replaceChildren();
    els.pagination.hidden = true;
    setListStatus(err.message, true, true);
  } finally {
    isLoading = false;
  }
}

function renderComments(comments) {
  const fragment = document.createDocumentFragment();

  comments.forEach((c) => {
    const li = document.createElement("li");
    const article = document.createElement("article");
    article.className = "comment";

    const header = document.createElement("header");
    header.className = "comment-header";

    const avatar = document.createElement("span");
    avatar.className = "comment-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = (c.name || "?").trim().charAt(0).toUpperCase();

    const meta = document.createElement("div");
    const author = document.createElement("p");
    author.className = "comment-author";
    author.textContent = c.name;               // textContent = no HTML injection

    const time = document.createElement("time");
    time.className = "comment-time";
    time.dateTime = c.created_at;
    time.textContent = formatRelativeTime(c.created_at);
    time.title = formatFullDate(c.created_at);

    meta.append(author, time);
    header.append(avatar, meta);

    const body = document.createElement("p");
    body.className = "comment-body";
    body.textContent = c.message;              // textContent = no HTML injection

    article.append(header, body);
    li.append(article);
    fragment.append(li);
  });

  els.list.replaceChildren(fragment);
}

function renderPagination() {
  els.pagination.hidden = totalPages <= 1;
  els.pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  els.prev.disabled = currentPage <= 1;
  els.next.disabled = currentPage >= totalPages;
}

function setListStatus(message, isError = false, showRetry = false) {
  els.listStatus.replaceChildren();
  els.listStatus.classList.toggle("is-error", isError);
  if (!message) return;

  const text = document.createElement("span");
  text.textContent = message;
  els.listStatus.append(text);

  if (showRetry) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-outline btn-small";
    retry.textContent = "Try again";
    retry.addEventListener("click", () => loadComments(currentPage));
    els.listStatus.append(document.createElement("br"), retry);
  }
}

/* ---------- Submit ---------- */
async function handleSubmit(event) {
  event.preventDefault();
  if (isSubmitting) return;                  // ignore rapid double-clicks

  setFormStatus("");
  const name = els.name.value.trim();
  const message = els.message.value.trim();

  // Client-side checks for quick feedback (server re-validates everything)
  let valid = true;
  if (!name) {
    showFieldError(els.name, els.nameError, "Please enter your name.");
    valid = false;
  } else if (name.length > MAX_NAME) {
    showFieldError(els.name, els.nameError, `Name must be ${MAX_NAME} characters or fewer.`);
    valid = false;
  }
  if (!message) {
    showFieldError(els.message, els.messageError, "Please write a comment (spaces alone don't count).");
    valid = false;
  } else if (message.length > MAX_MESSAGE) {
    showFieldError(els.message, els.messageError, `Comment must be ${MAX_MESSAGE} characters or fewer.`);
    valid = false;
  }
  if (!valid) {
    (els.form.querySelector('[aria-invalid="true"]') || els.name).focus();
    return;
  }

  setSubmitting(true);
  try {
    await apiRequest(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, message }),
    });

    els.form.reset();
    updateCharCount();
    setFormStatus("Thanks! Your comment was posted.", "success");
    await loadComments(1);                   // newest comments appear on page 1
  } catch (err) {
    if (err.field === "name") showFieldError(els.name, els.nameError, err.message);
    else if (err.field === "message") showFieldError(els.message, els.messageError, err.message);
    setFormStatus(err.message, "error");
  } finally {
    setSubmitting(false);
  }
}

function setSubmitting(state) {
  isSubmitting = state;
  els.submit.disabled = state;
  els.submit.classList.toggle("is-loading", state);
  els.submit.setAttribute("aria-busy", String(state));
  els.submit.querySelector(".btn-label").textContent = state ? "Posting" : "Post Comment";
}

/* ---------- Form helpers ---------- */
function updateCharCount() {
  const length = els.message.value.length;
  els.count.textContent = `${length} / ${MAX_MESSAGE} characters`;
  els.count.classList.toggle("is-near-limit", length >= MAX_MESSAGE * 0.9);
}

function showFieldError(input, errorEl, message) {
  input.setAttribute("aria-invalid", "true");
  errorEl.textContent = message;
}

function clearFieldError(input, errorEl) {
  input.removeAttribute("aria-invalid");
  errorEl.textContent = "";
}

function setFormStatus(message, type) {
  els.formStatus.textContent = message;
  els.formStatus.classList.toggle("is-error", type === "error");
  els.formStatus.classList.toggle("is-success", type === "success");
}

/* ---------- Time formatting (timestamp comes from the server) ---------- */
function formatRelativeTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  if (days < 7) return rtf.format(-days, "day");
  return formatFullDate(isoString);
}

function formatFullDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}
