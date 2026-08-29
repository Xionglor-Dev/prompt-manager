/**
 * search.js — real-time full-text matching across prompt fields.
 */
const Search = (() => {
  'use strict';

  /** Lower-case and strip accents so "café" matches "cafe". */
  function normalize(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function tokenize(query) {
    return normalize(query).trim().split(/\s+/).filter(Boolean);
  }

  function haystack(prompt) {
    return normalize(
      [
        prompt.title,
        prompt.description,
        prompt.content,
        (prompt.tags || []).join(' '),
        prompt.category,
        prompt.platform,
      ].join('\n'),
    );
  }

  /** Every word in the query must appear somewhere in the prompt. */
  function matches(prompt, query) {
    const tokens = tokenize(query);
    if (tokens.length === 0) return true;
    const text = haystack(prompt);
    return tokens.every((token) => text.includes(token));
  }

  function filter(prompts, query) {
    if (tokenize(query).length === 0) return prompts;
    return prompts.filter((prompt) => matches(prompt, query));
  }

  return Object.freeze({ normalize, tokenize, matches, filter });
})();
