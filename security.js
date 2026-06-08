/**
 * Базовая клиентская защита статического сайта.
 */
(function () {
  'use strict';

  const RATE_PREFIX = 'site_sec_rate_';

  function sanitizeText(value, maxLength = 500) {
    if (typeof value !== 'string') return '';
    return value
      .replace(/<[^>]*>/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLength);
  }

  function isHoneypotFilled(form) {
    const field = form.querySelector('[data-honeypot]');
    return Boolean(field && field.value.trim());
  }

  function checkRateLimit(key, limitMs = 60000) {
    try {
      const storageKey = RATE_PREFIX + key;
      const last = Number(sessionStorage.getItem(storageKey) || 0);
      const now = Date.now();
      if (now - last < limitMs) return false;
      sessionStorage.setItem(storageKey, String(now));
      return true;
    } catch {
      return true;
    }
  }

  function checkFormTiming(form, minSeconds = 3) {
    const readyAt = Number(form.dataset.formReady || 0);
    if (!readyAt) return false;
    return Date.now() - readyAt >= minSeconds * 1000;
  }

  function initFormTiming(form) {
    if (!form || form.dataset.formReady) return;
    form.dataset.formReady = String(Date.now());
  }

  function initProtectedForms() {
    document.querySelectorAll('[data-protected-form]').forEach(initFormTiming);
  }

  function blockSuspiciousLinks() {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;

      const href = (link.getAttribute('href') || '').trim().toLowerCase();
      if (href.startsWith('javascript:') || href.startsWith('data:text/html')) {
        event.preventDefault();
      }
    });
  }

  window.SiteSecurity = {
    sanitizeText,
    isHoneypotFilled,
    checkRateLimit,
    checkFormTiming,
    initFormTiming,
    initProtectedForms
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initProtectedForms();
      blockSuspiciousLinks();
    });
  } else {
    initProtectedForms();
    blockSuspiciousLinks();
  }
})();
