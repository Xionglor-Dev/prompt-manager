/**
 * filters.js — UI filter/sort state (kept separate from stored data) and the
 * pipeline that turns the full prompt list into what is displayed.
 */
const Filters = (() => {
  'use strict';

  const VIEWS = ['all', 'favorites', 'recent'];
  const LAYOUTS = ['grid', 'list'];

  const state = {
    view: 'all',        // 'all' | 'favorites' | 'recent'
    category: null,     // category name or null for all categories
    favoritesOnly: false,
    query: '',
    sort: 'newest',
    layout: 'grid',
  };

  const time = (iso) => (iso ? Date.parse(iso) || 0 : 0);
  const byTitle = (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });

  const SORTERS = {
    newest: (a, b) => time(b.createdAt) - time(a.createdAt),
    oldest: (a, b) => time(a.createdAt) - time(b.createdAt),
    updated: (a, b) => time(b.updatedAt) - time(a.updatedAt),
    az: byTitle,
    za: (a, b) => byTitle(b, a),
  };

  const byLastOpened = (a, b) => time(b.lastOpenedAt) - time(a.lastOpenedAt);

  function get() {
    return { ...state };
  }

  function set(patch) {
    if (patch.view !== undefined && VIEWS.includes(patch.view)) state.view = patch.view;
    if (patch.category !== undefined) state.category = patch.category || null;
    if (patch.favoritesOnly !== undefined) state.favoritesOnly = Boolean(patch.favoritesOnly);
    if (patch.query !== undefined) state.query = String(patch.query);
    if (patch.sort !== undefined && SORTERS[patch.sort]) state.sort = patch.sort;
    if (patch.layout !== undefined && LAYOUTS.includes(patch.layout)) state.layout = patch.layout;
    return get();
  }

  /** Sidebar view buttons reset the category; sidebar categories reset the view. */
  function setView(view) {
    return set({ view, category: null });
  }

  function setCategory(category) {
    return set({ view: 'all', category });
  }

  /** True when something beyond the base view narrows the list. */
  function isNarrowed() {
    return Boolean(state.query.trim() || state.favoritesOnly || state.category || state.view !== 'all');
  }

  function apply(prompts) {
    let list = prompts;
    if (state.view === 'favorites' || state.favoritesOnly) list = list.filter((p) => p.favorite);
    if (state.view === 'recent') list = list.filter((p) => Boolean(p.lastOpenedAt));
    if (state.category) list = list.filter((p) => p.category === state.category);
    list = Search.filter(list, state.query);

    const sorter = state.view === 'recent' ? byLastOpened : SORTERS[state.sort] || SORTERS.newest;
    return [...list].sort(sorter);
  }

  return Object.freeze({ VIEWS, LAYOUTS, SORTERS, get, set, setView, setCategory, isNarrowed, apply });
})();
