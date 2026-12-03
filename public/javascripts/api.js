/**
 * api.js – one small helper for talking to our JSON API.
 * Turns every failure (server down, timeout, bad JSON, 4xx/5xx) into an
 * ApiError with a message that is safe to show to customers.
 */
(function () {
  'use strict';

  const FRIENDLY = {
    network: "We couldn't reach the Downtown Donuts server. Please check your connection and try again.",
    timeout: 'The server is taking too long to respond. Please try again in a moment.',
    generic: 'Something went wrong on our end. Please try again shortly.'
  };

  class ApiError extends Error {
    constructor(message, status, fields) {
      super(message);
      this.name = 'ApiError';
      this.status = status; // kept for our own logic; never shown to the user
      this.fields = fields || null;
    }
  }

  async function requestJSON(url, options = {}, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res;
    try {
      res = await fetch(url, {
        ...options,
        headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
        signal: controller.signal
      });
    } catch (err) {
      // fetch only rejects for network-level failures (server down, offline) or our abort.
      throw new ApiError(err.name === 'AbortError' ? FRIENDLY.timeout : FRIENDLY.network, 0);
    } finally {
      clearTimeout(timer);
    }

    let data = null;
    try {
      data = await res.json();
    } catch (err) {
      data = null; // e.g. a proxy returned an HTML error page
    }

    if (!res.ok) {
      const message = data && typeof data.error === 'string' ? data.error : FRIENDLY.generic;
      throw new ApiError(message, res.status, data && data.fields);
    }
    if (!data) throw new ApiError(FRIENDLY.generic, res.status);
    return data;
  }

  window.DD = window.DD || {};
  window.DD.requestJSON = requestJSON;
  window.DD.ApiError = ApiError;
})();
