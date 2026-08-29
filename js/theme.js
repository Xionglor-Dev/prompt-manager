/**
 * theme.js — light/dark theme handling. Loaded in <head> (after storage.js)
 * so the saved theme is applied before the first paint.
 */
const Theme = (() => {
  'use strict';

  const root = document.documentElement;
  const THEMES = ['light', 'dark'];

  function systemPreference() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function current() {
    return root.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function apply(theme) {
    const next = THEMES.includes(theme) ? theme : 'light';
    root.dataset.theme = next;
    document.dispatchEvent(new CustomEvent('themechange', { detail: next }));
    return next;
  }

  /** Persist and apply a theme. */
  function set(theme) {
    const next = apply(theme);
    Store.saveSettings({ theme: next });
    return next;
  }

  function toggle() {
    return set(current() === 'dark' ? 'light' : 'dark');
  }

  function init() {
    const saved = Store.getSettings().theme;
    apply(THEMES.includes(saved) ? saved : systemPreference());

    // Follow the OS preference only while the user has not chosen explicitly.
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
        if (!THEMES.includes(Store.getSettings().theme)) apply(event.matches ? 'dark' : 'light');
      });
    }
  }

  init();

  return Object.freeze({ current, apply, set, toggle });
})();
