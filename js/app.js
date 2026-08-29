/**
 * app.js — wires the UI together: rendering pipeline, dialogs, menus, toasts,
 * keyboard shortcuts, category management and import/export.
 */
const App = (() => {
  'use strict';

  const { h, icon } = Prompts;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
  const MOBILE_QUERY = '(max-width: 820px)';
  const TOAST_DURATION = 2600;
  const MAX_TOASTS = 4;

  const dom = {};

  /** Transient UI state — never persisted. */
  const ui = {
    editingId: null,
    detailId: null,
    reopenDetailAfterEdit: false,
    formTags: [],
    menuCleanup: null,
    menuAnchor: null,
    inputResult: null,
    inputValidate: null,
  };

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    cacheDom();
    restoreSettings();
    applyPlatformHints();
    bindHeader();
    bindSidebar();
    bindToolbar();
    bindGrid();
    bindPromptForm();
    bindDetail();
    bindConfirm();
    bindInputDialog();
    bindSettings();
    bindDialogs();
    bindGlobal();
    render();
  }

  function cacheDom() {
    Object.assign(dom, {
      body: document.body,
      menuBtn: $('#menu-btn'),
      brand: $('#brand'),
      headerSearch: $('#header-search'),
      searchKbd: $('#search-kbd'),
      mobileSearchBtn: $('#mobile-search-btn'),
      themeBtn: $('#theme-btn'),
      newPromptBtn: $('#new-prompt-btn'),
      sidebar: $('#sidebar'),
      sidebarOverlay: $('#sidebar-overlay'),
      viewButtons: $$('.nav-item[data-view]'),
      countAll: $('#count-all'),
      countFavorites: $('#count-favorites'),
      countRecent: $('#count-recent'),
      categoryList: $('#category-list'),
      addCategoryBtn: $('#add-category-btn'),
      settingsBtn: $('#settings-btn'),
      pageTitle: $('#page-title'),
      promptCount: $('#prompt-count'),
      toolbarSearch: $('#toolbar-search'),
      categorySelect: $('#category-select'),
      favoritesToggle: $('#favorites-toggle'),
      sortSelect: $('#sort-select'),
      layoutButtons: $$('.segment[data-layout]'),
      grid: $('#prompt-grid'),
      emptyState: $('#empty-state'),
      emptyCreateBtn: $('#empty-create-btn'),
      noResults: $('#no-results'),
      noResultsTitle: $('#no-results-title'),
      noResultsText: $('#no-results-text'),
      promptDialog: $('#prompt-dialog'),
      promptForm: $('#prompt-form'),
      promptDialogTitle: $('#prompt-dialog-title'),
      promptSubmit: $('#prompt-submit-btn'),
      fTitle: $('#f-title'),
      fTitleError: $('#f-title-error'),
      fDescription: $('#f-description'),
      fCategory: $('#f-category'),
      fPlatform: $('#f-platform'),
      tagEditor: $('#tag-editor'),
      tagChips: $('#tag-chips'),
      tagInput: $('#f-tag-input'),
      fContent: $('#f-content'),
      fContentError: $('#f-content-error'),
      fNotes: $('#f-notes'),
      fFavorite: $('#f-favorite'),
      detailDialog: $('#detail-dialog'),
      detailBody: $('#detail-body'),
      detailFavoriteBtn: $('#detail-favorite-btn'),
      confirmDialog: $('#confirm-dialog'),
      confirmTitle: $('#confirm-title'),
      confirmMessage: $('#confirm-message'),
      confirmOk: $('#confirm-ok'),
      inputDialog: $('#input-dialog'),
      inputForm: $('#input-form'),
      inputTitle: $('#input-title'),
      inputLabel: $('#input-label'),
      inputValue: $('#input-value'),
      inputError: $('#input-error'),
      inputOk: $('#input-ok'),
      settingsDialog: $('#settings-dialog'),
      themeChoices: $$('[data-theme-choice]'),
      exportBtn: $('#export-btn'),
      importBtn: $('#import-btn'),
      importFile: $('#import-file'),
      storageSummary: $('#storage-summary'),
      menu: $('#context-menu'),
      toasts: $('#toasts'),
    });
  }

  function restoreSettings() {
    const settings = Store.getSettings();
    Filters.set({ layout: settings.layout, sort: settings.sort });
  }

  function applyPlatformHints() {
    const mod = IS_MAC ? '⌘' : 'Ctrl';
    dom.searchKbd.textContent = `${mod}K`;
    $$('.mod-key').forEach((el) => { el.textContent = mod; });
    updateThemeButton();
  }

  const isMobile = () => window.matchMedia(MOBILE_QUERY).matches;

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function render() {
    const prompts = Store.getPrompts();
    const categories = Store.getCategories();
    const visible = Filters.apply(prompts);
    const focusMemo = rememberGridFocus();

    renderSidebar(prompts, categories);
    renderToolbar(categories);
    renderHeading(prompts, visible);
    renderList(prompts, visible);
    restoreGridFocus(focusMemo);
  }

  function renderSidebar(prompts, categories) {
    const state = Filters.get();
    const counts = Store.countByCategory(prompts);

    dom.countAll.textContent = prompts.length;
    dom.countFavorites.textContent = prompts.filter((p) => p.favorite).length;
    dom.countRecent.textContent = prompts.filter((p) => p.lastOpenedAt).length;

    dom.viewButtons.forEach((button) => {
      const active = state.view === button.dataset.view && (button.dataset.view !== 'all' || !state.category);
      setActive(button, active);
    });

    dom.categoryList.replaceChildren(
      ...categories.map((name) => renderCategoryItem(name, counts[name] || 0, state.view === 'all' && state.category === name)),
    );
  }

  function renderCategoryItem(name, count, active) {
    const protectedCategory = name === Store.FALLBACK_CATEGORY;
    const item = h(
      'button',
      { type: 'button', class: `nav-item${active ? ' is-active' : ''}`, 'data-category': name, 'aria-current': active ? 'page' : null },
      h('span', { class: 'cat-dot', style: { '--hue': hueFor(name) }, 'aria-hidden': 'true' }),
      h('span', { class: 'nav-label' }, name),
      h('span', { class: 'count' }, String(count), h('span', { class: 'visually-hidden' }, ` ${count === 1 ? 'prompt' : 'prompts'}`)),
    );
    const more = protectedCategory
      ? null
      : h(
          'button',
          {
            type: 'button',
            class: 'icon-btn icon-btn-sm nav-more',
            'data-category-menu': name,
            'aria-haspopup': 'menu',
            'aria-expanded': 'false',
            'aria-label': `Options for ${name}`,
            title: 'Category options',
          },
          icon('more'),
        );
    return h('li', { class: 'nav-row' }, item, more);
  }

  /** Stable, muted hue per category name for the sidebar dot. */
  function hueFor(name) {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return hash % 360;
  }

  function setActive(button, active) {
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }

  function renderToolbar(categories) {
    const state = Filters.get();

    fillCategorySelect(dom.categorySelect, categories, state.category || '', { includeAll: true });
    syncInput(dom.headerSearch, state.query);
    syncInput(dom.toolbarSearch, state.query);

    const inFavorites = state.view === 'favorites';
    dom.favoritesToggle.setAttribute('aria-pressed', String(inFavorites || state.favoritesOnly));
    dom.favoritesToggle.disabled = inFavorites;

    dom.sortSelect.value = state.sort;
    dom.sortSelect.disabled = state.view === 'recent';
    dom.sortSelect.title = state.view === 'recent' ? 'Recent prompts are sorted by last opened' : '';

    dom.layoutButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.layout === state.layout)));
  }

  function fillCategorySelect(select, categories, value, { includeAll = false } = {}) {
    const options = [];
    if (includeAll) options.push(h('option', { value: '' }, 'All categories'));
    for (const name of categories) options.push(h('option', { value: name }, name));
    select.replaceChildren(...options);
    select.value = categories.includes(value) || (includeAll && value === '') ? value : includeAll ? '' : Store.FALLBACK_CATEGORY;
  }

  function syncInput(input, value) {
    if (input.value !== value) input.value = value;
  }

  function renderHeading(prompts, visible) {
    const state = Filters.get();
    const titles = { favorites: 'Favorites', recent: 'Recent' };
    let title = titles[state.view] || 'My Prompts';
    if (state.view === 'all' && state.category) title = state.category;
    dom.pageTitle.textContent = title;
    document.title = `${title === 'My Prompts' ? 'PromptVault' : `${title} · PromptVault`}`;

    const total = prompts.length;
    const plural = (n) => (n === 1 ? 'prompt' : 'prompts');
    dom.promptCount.textContent = visible.length !== total ? `${visible.length} of ${total} ${plural(total)}` : `${total} ${plural(total)}`;
  }

  function renderList(prompts, visible) {
    const state = Filters.get();
    const nothingSaved = prompts.length === 0;
    const noMatches = !nothingSaved && visible.length === 0;

    dom.emptyState.hidden = !nothingSaved;
    dom.noResults.hidden = !noMatches;
    dom.grid.hidden = nothingSaved || noMatches;
    dom.grid.classList.toggle('is-list', state.layout === 'list');

    if (noMatches) {
      const [title, text] = noResultsCopy(state);
      dom.noResultsTitle.textContent = title;
      dom.noResultsText.textContent = text;
    }
    Prompts.renderCards(dom.grid, visible);
  }

  function noResultsCopy(state) {
    if (state.query.trim()) return ['No prompts found.', 'Try another search or create a new prompt.'];
    if (state.view === 'favorites' || state.favoritesOnly) return ['No favorites yet', 'Click the star on any prompt to keep it here.'];
    if (state.view === 'recent') return ['No recent prompts', 'Prompts you open will show up here.'];
    if (state.category) return [`No prompts in ${state.category}`, 'Create a prompt in this category to see it here.'];
    return ['No prompts found.', 'Try another search or create a new prompt.'];
  }

  function rememberGridFocus() {
    const active = document.activeElement;
    if (!active || !dom.grid.contains(active)) return null;
    const card = active.closest('.card');
    return card ? { id: card.dataset.id, action: active.dataset.action || 'open' } : null;
  }

  function restoreGridFocus(memo) {
    if (!memo) return;
    const target = $(`.card[data-id="${CSS.escape(memo.id)}"] [data-action="${memo.action}"]`, dom.grid);
    if (target) target.focus();
  }

  /* ------------------------------------------------------------------ */
  /* Header                                                              */
  /* ------------------------------------------------------------------ */

  function bindHeader() {
    dom.menuBtn.addEventListener('click', () => toggleSidebar());
    dom.sidebarOverlay.addEventListener('click', () => toggleSidebar(false));
    dom.brand.addEventListener('click', (event) => {
      event.preventDefault();
      Filters.set({ view: 'all', category: null, favoritesOnly: false, query: '' });
      render();
    });
    dom.headerSearch.addEventListener('input', () => setQuery(dom.headerSearch.value));
    dom.toolbarSearch.addEventListener('input', () => setQuery(dom.toolbarSearch.value));
    [dom.headerSearch, dom.toolbarSearch].forEach((input) => {
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && input.value) {
          event.preventDefault();
          setQuery('');
        }
      });
    });
    dom.mobileSearchBtn.addEventListener('click', () => focusSearch());
    dom.themeBtn.addEventListener('click', () => Theme.toggle());
    document.addEventListener('themechange', updateThemeButton);
    dom.newPromptBtn.addEventListener('click', () => openPromptForm());
  }

  function setQuery(query) {
    Filters.set({ query });
    render();
  }

  function focusSearch() {
    const target = dom.headerSearch.offsetParent ? dom.headerSearch : dom.toolbarSearch;
    target.focus();
    target.select();
    if (target === dom.toolbarSearch) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function updateThemeButton() {
    const dark = Theme.current() === 'dark';
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    dom.themeBtn.setAttribute('aria-label', label);
    dom.themeBtn.title = label;
    dom.themeChoices.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === Theme.current())));
  }

  function toggleSidebar(force) {
    const open = typeof force === 'boolean' ? force : !dom.body.classList.contains('sidebar-open');
    dom.body.classList.toggle('sidebar-open', open);
    dom.menuBtn.setAttribute('aria-expanded', String(open));
    dom.menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }

  /* ------------------------------------------------------------------ */
  /* Sidebar                                                             */
  /* ------------------------------------------------------------------ */

  function bindSidebar() {
    dom.viewButtons.forEach((button) => {
      button.addEventListener('click', () => {
        Filters.setView(button.dataset.view);
        render();
        if (isMobile()) toggleSidebar(false);
      });
    });

    dom.categoryList.addEventListener('click', (event) => {
      const menuButton = event.target.closest('[data-category-menu]');
      if (menuButton) {
        openCategoryMenu(menuButton.dataset.categoryMenu, menuButton);
        return;
      }
      const item = event.target.closest('[data-category]');
      if (!item) return;
      Filters.setCategory(item.dataset.category);
      render();
      if (isMobile()) toggleSidebar(false);
    });

    dom.addCategoryBtn.addEventListener('click', () => createCategory());
    dom.settingsBtn.addEventListener('click', () => openSettings());
  }

  async function createCategory() {
    const name = await inputDialog({
      title: 'New category',
      label: 'Category name',
      placeholder: 'e.g. Marketing',
      confirmLabel: 'Create',
      validate: (value) => Store.validateCategoryName(value),
    });
    if (name === null) return;
    const result = Store.addCategory(name);
    if (!result.ok) return toast(result.error, 'error');
    Filters.setCategory(result.name);
    render();
    toast('Category created');
  }

  async function renameCategory(name) {
    const next = await inputDialog({
      title: 'Rename category',
      label: 'Category name',
      value: name,
      confirmLabel: 'Rename',
      validate: (value) => Store.validateCategoryName(value, { current: name }),
    });
    if (next === null || next === name) return;
    const result = Store.renameCategory(name, next);
    if (!result.ok) return toast(result.error, 'error');
    if (Filters.get().category === name) Filters.set({ category: result.name });
    render();
    toast('Category renamed');
  }

  async function deleteCategory(name) {
    const count = Store.countByCategory()[name] || 0;
    const detail = count
      ? `${count} ${count === 1 ? 'prompt' : 'prompts'} will be moved to "${Store.FALLBACK_CATEGORY}". No prompts will be deleted.`
      : 'This category has no prompts.';
    const ok = await confirmDialog({ title: `Delete "${name}"?`, message: detail, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    const result = Store.deleteCategory(name);
    if (!result.ok) return toast(result.error, 'error');
    if (Filters.get().category === name) Filters.set({ category: null });
    render();
    toast('Category deleted');
  }

  function openCategoryMenu(name, anchor) {
    openMenu(anchor, [
      { label: 'Rename', icon: 'edit', action: () => renameCategory(name) },
      { label: 'Delete', icon: 'trash', danger: true, action: () => deleteCategory(name) },
    ]);
  }

  /* ------------------------------------------------------------------ */
  /* Toolbar                                                             */
  /* ------------------------------------------------------------------ */

  function bindToolbar() {
    dom.categorySelect.addEventListener('change', () => {
      Filters.set({ category: dom.categorySelect.value || null });
      render();
    });
    dom.favoritesToggle.addEventListener('click', () => {
      Filters.set({ favoritesOnly: !Filters.get().favoritesOnly });
      render();
    });
    dom.sortSelect.addEventListener('change', () => {
      Filters.set({ sort: dom.sortSelect.value });
      Store.saveSettings({ sort: Filters.get().sort });
      render();
    });
    dom.layoutButtons.forEach((button) => {
      button.addEventListener('click', () => {
        Filters.set({ layout: button.dataset.layout });
        Store.saveSettings({ layout: Filters.get().layout });
        render();
      });
    });
    dom.emptyCreateBtn.addEventListener('click', () => openPromptForm());
  }

  /* ------------------------------------------------------------------ */
  /* Prompt grid                                                         */
  /* ------------------------------------------------------------------ */

  function bindGrid() {
    dom.grid.addEventListener('click', (event) => {
      const card = event.target.closest('.card');
      if (!card) return;
      const id = card.dataset.id;
      const actionEl = event.target.closest('[data-action]');
      if (actionEl) {
        handleCardAction(actionEl.dataset.action, id, actionEl);
        return;
      }
      // Let people select text on a card without opening it.
      const selection = window.getSelection();
      if (selection && selection.toString()) return;
      openDetail(id);
    });
  }

  function handleCardAction(action, id, element) {
    switch (action) {
      case 'open':
        openDetail(id);
        break;
      case 'favorite':
        toggleFavorite(id);
        break;
      case 'copy':
        copyPrompt(id);
        break;
      case 'menu':
        openCardMenu(id, element);
        break;
      default:
        break;
    }
  }

  function openCardMenu(id, anchor) {
    const prompt = Store.getPrompt(id);
    if (!prompt) return;
    openMenu(anchor, [
      { label: 'Open', icon: 'open', action: () => openDetail(id) },
      { label: 'Edit', icon: 'edit', action: () => openPromptForm(prompt) },
      { label: 'Copy prompt', icon: 'copy', action: () => copyPrompt(id) },
      { label: prompt.favorite ? 'Remove from favorites' : 'Add to favorites', icon: 'star', action: () => toggleFavorite(id) },
      'divider',
      { label: 'Delete', icon: 'trash', danger: true, action: () => deletePrompt(id) },
    ]);
  }

  function toggleFavorite(id) {
    const favorite = Store.toggleFavorite(id);
    if (favorite === null) return;
    render();
    if (ui.detailId === id) updateDetailFavorite(favorite);
    toast(favorite ? 'Added to favorites' : 'Removed from favorites');
  }

  async function copyPrompt(id) {
    const prompt = Store.getPrompt(id);
    if (!prompt) return;
    const ok = await copyText(prompt.content);
    toast(ok ? 'Prompt copied!' : 'Could not copy to clipboard', ok ? 'success' : 'error');
  }

  async function deletePrompt(id) {
    const prompt = Store.getPrompt(id);
    if (!prompt) return;
    const ok = await confirmDialog({
      title: 'Delete this prompt?',
      message: 'This action cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    Store.deletePrompt(id);
    if (ui.detailId === id) closeDialog(dom.detailDialog);
    render();
    toast('Prompt deleted');
  }

  /* ------------------------------------------------------------------ */
  /* Detail view                                                         */
  /* ------------------------------------------------------------------ */

  function bindDetail() {
    dom.detailDialog.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl || !ui.detailId) return;
      const id = ui.detailId;
      switch (actionEl.dataset.action) {
        case 'copy':
          copyPrompt(id);
          break;
        case 'copy-generated':
          copyGenerated();
          break;
        case 'edit': {
          const prompt = Store.getPrompt(id);
          if (!prompt) return;
          ui.reopenDetailAfterEdit = true;
          closeDialog(dom.detailDialog);
          openPromptForm(prompt);
          break;
        }
        case 'favorite':
          toggleFavorite(id);
          break;
        case 'delete':
          deletePrompt(id);
          break;
        default:
          break;
      }
    });

    dom.detailDialog.addEventListener('submit', (event) => {
      if (event.target.id !== 'variables-form') return;
      event.preventDefault();
      generatePrompt(event.target);
    });

    dom.detailDialog.addEventListener('close', () => {
      ui.detailId = null;
    });
  }

  function openDetail(id) {
    const prompt = Store.markOpened(id);
    if (!prompt) return;
    closeMenu();
    ui.detailId = id;
    Prompts.renderDetail(dom.detailBody, prompt);
    updateDetailFavorite(prompt.favorite);
    showDialog(dom.detailDialog);
    dom.detailBody.scrollTop = 0;
    render(); // sidebar "Recent" count + lastOpened ordering
  }

  function updateDetailFavorite(favorite) {
    const button = dom.detailFavoriteBtn;
    button.classList.toggle('is-favorite', favorite);
    button.setAttribute('aria-pressed', String(favorite));
    $('.star-btn-label', button).textContent = favorite ? 'Favorited' : 'Favorite';
  }

  function generatePrompt(form) {
    const prompt = Store.getPrompt(ui.detailId);
    if (!prompt) return;
    const values = {};
    $$('[data-variable]', form).forEach((input) => { values[input.dataset.variable] = input.value; });
    const output = $('#generated-output', dom.detailBody);
    const content = $('#generated-content', dom.detailBody);
    content.textContent = Prompts.fillVariables(prompt.content, values);
    output.hidden = false;
    output.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  async function copyGenerated() {
    const content = $('#generated-content', dom.detailBody);
    if (!content || !content.textContent) return;
    const ok = await copyText(content.textContent);
    toast(ok ? 'Generated prompt copied!' : 'Could not copy to clipboard', ok ? 'success' : 'error');
  }

  /* ------------------------------------------------------------------ */
  /* Create / edit form                                                  */
  /* ------------------------------------------------------------------ */

  function bindPromptForm() {
    dom.promptForm.addEventListener('submit', handlePromptSubmit);
    dom.promptDialog.addEventListener('close', handlePromptDialogClosed);

    [dom.fTitle, dom.fContent].forEach((field) => {
      field.addEventListener('input', () => showFieldError(field, null));
    });

    dom.tagInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ',') {
        event.preventDefault();
        commitTagInput();
      } else if (event.key === 'Backspace' && !dom.tagInput.value && ui.formTags.length) {
        ui.formTags.pop();
        renderTagChips();
      }
    });
    dom.tagInput.addEventListener('blur', commitTagInput);
    dom.tagChips.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-remove-tag]');
      if (!remove) return;
      ui.formTags.splice(Number(remove.dataset.removeTag), 1);
      renderTagChips();
      dom.tagInput.focus();
    });
    dom.tagEditor.addEventListener('click', (event) => {
      if (event.target === dom.tagEditor) dom.tagInput.focus();
    });
  }

  function openPromptForm(prompt = null) {
    closeMenu();
    ui.editingId = prompt ? prompt.id : null;
    dom.promptDialogTitle.textContent = prompt ? 'Edit Prompt' : 'New Prompt';
    dom.promptSubmit.textContent = prompt ? 'Update Prompt' : 'Save Prompt';

    const defaultCategory = Filters.get().category || Store.FALLBACK_CATEGORY;
    fillCategorySelect(dom.fCategory, Store.getCategories(), prompt ? prompt.category : defaultCategory);

    dom.fTitle.value = prompt ? prompt.title : '';
    dom.fDescription.value = prompt ? prompt.description : '';
    dom.fPlatform.value = prompt ? prompt.platform : 'Claude';
    dom.fContent.value = prompt ? prompt.content : '';
    dom.fNotes.value = prompt ? prompt.notes : '';
    dom.fFavorite.checked = prompt ? prompt.favorite : false;
    ui.formTags = prompt ? [...prompt.tags] : [];
    dom.tagInput.value = '';
    renderTagChips();
    showFieldError(dom.fTitle, null);
    showFieldError(dom.fContent, null);

    showDialog(dom.promptDialog);
    $('.dialog-body', dom.promptDialog).scrollTop = 0;
    dom.fTitle.focus();
  }

  function readForm() {
    return {
      title: dom.fTitle.value.trim(),
      description: dom.fDescription.value.trim(),
      category: dom.fCategory.value,
      platform: dom.fPlatform.value,
      tags: [...ui.formTags],
      content: dom.fContent.value,
      notes: dom.fNotes.value.trim(),
      favorite: dom.fFavorite.checked,
    };
  }

  function handlePromptSubmit(event) {
    event.preventDefault();
    commitTagInput();
    const data = readForm();

    let firstInvalid = null;
    if (!data.title) {
      showFieldError(dom.fTitle, 'Please give this prompt a title.');
      firstInvalid = firstInvalid || dom.fTitle;
    }
    if (!data.content.trim()) {
      showFieldError(dom.fContent, 'The prompt content cannot be empty.');
      firstInvalid = firstInvalid || dom.fContent;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    if (ui.editingId) {
      Store.updatePrompt(ui.editingId, data);
      toast('Prompt updated');
    } else {
      const created = Store.addPrompt(data);
      toast('Prompt saved');
      // Make sure the new prompt is actually visible.
      const state = Filters.get();
      if ((state.category && state.category !== created.category) || state.query || state.view === 'recent') {
        Filters.set({ view: 'all', category: null, query: '' });
      }
    }
    closeDialog(dom.promptDialog);
    render();
  }

  function handlePromptDialogClosed() {
    const id = ui.editingId;
    const reopen = ui.reopenDetailAfterEdit;
    ui.editingId = null;
    ui.reopenDetailAfterEdit = false;
    if (reopen && id && Store.getPrompt(id)) openDetail(id);
  }

  function showFieldError(field, message) {
    const errorEl = $(`#${field.id}-error`);
    if (!errorEl) return;
    errorEl.textContent = message || '';
    errorEl.hidden = !message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function addTag(raw) {
    const tag = String(raw).trim().replace(/^#+/, '').slice(0, 30);
    if (!tag) return false;
    if (ui.formTags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) return false;
    ui.formTags.push(tag);
    return true;
  }

  function commitTagInput() {
    const value = dom.tagInput.value;
    if (!value.trim()) return;
    value.split(',').forEach(addTag);
    dom.tagInput.value = '';
    renderTagChips();
  }

  function renderTagChips() {
    dom.tagChips.replaceChildren(
      ...ui.formTags.map((tag, index) =>
        h(
          'li',
          { class: 'chip' },
          `#${tag}`,
          h('button', { type: 'button', class: 'chip-remove', 'data-remove-tag': index, 'aria-label': `Remove tag ${tag}` }, icon('x')),
        ),
      ),
    );
  }

  /* ------------------------------------------------------------------ */
  /* Generic dialogs                                                     */
  /* ------------------------------------------------------------------ */

  function bindDialogs() {
    $$('dialog').forEach((dialog) => {
      // Buttons marked data-close dismiss their dialog.
      dialog.addEventListener('click', (event) => {
        if (event.target.closest('[data-close]')) {
          closeDialog(dialog);
          return;
        }
        // Click on the backdrop (outside the panel) closes non-form dialogs.
        if (event.target === dialog && dialog !== dom.promptDialog) closeDialog(dialog);
      });
    });
  }

  function showDialog(dialog) {
    closeMenu();
    if (!dialog.open) dialog.showModal();
  }

  function closeDialog(dialog) {
    if (dialog.open) dialog.close();
  }

  function bindConfirm() {
    dom.confirmOk.addEventListener('click', () => dom.confirmDialog.close('ok'));
  }

  function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false }) {
    return new Promise((resolve) => {
      dom.confirmTitle.textContent = title;
      dom.confirmMessage.textContent = message;
      dom.confirmOk.textContent = confirmLabel;
      dom.confirmOk.classList.toggle('btn-danger', danger);
      dom.confirmOk.classList.toggle('btn-primary', !danger);
      dom.confirmDialog.returnValue = '';
      dom.confirmDialog.addEventListener('close', () => resolve(dom.confirmDialog.returnValue === 'ok'), { once: true });
      showDialog(dom.confirmDialog);
      // Default focus lands on the safe choice for destructive actions.
      (danger ? $('[data-close]', dom.confirmDialog) : dom.confirmOk).focus();
    });
  }

  function bindInputDialog() {
    dom.inputForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = dom.inputValue.value.trim();
      const error = ui.inputValidate ? ui.inputValidate(value) : value ? null : 'Please enter a value.';
      if (error) {
        dom.inputError.textContent = error;
        dom.inputError.hidden = false;
        dom.inputValue.setAttribute('aria-invalid', 'true');
        dom.inputValue.focus();
        return;
      }
      ui.inputResult = value;
      dom.inputDialog.close('ok');
    });
    dom.inputValue.addEventListener('input', () => {
      dom.inputError.hidden = true;
      dom.inputValue.removeAttribute('aria-invalid');
    });
  }

  function inputDialog({ title, label, value = '', placeholder = '', confirmLabel = 'Save', validate = null }) {
    return new Promise((resolve) => {
      dom.inputTitle.textContent = title;
      dom.inputLabel.textContent = label;
      dom.inputValue.value = value;
      dom.inputValue.placeholder = placeholder;
      dom.inputOk.textContent = confirmLabel;
      dom.inputError.hidden = true;
      dom.inputValue.removeAttribute('aria-invalid');
      ui.inputValidate = validate;
      ui.inputResult = null;
      dom.inputDialog.returnValue = '';
      dom.inputDialog.addEventListener(
        'close',
        () => {
          const result = dom.inputDialog.returnValue === 'ok' ? ui.inputResult : null;
          ui.inputValidate = null;
          resolve(result);
        },
        { once: true },
      );
      showDialog(dom.inputDialog);
      dom.inputValue.focus();
      dom.inputValue.select();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Settings, export & import                                           */
  /* ------------------------------------------------------------------ */

  function bindSettings() {
    dom.themeChoices.forEach((button) => button.addEventListener('click', () => Theme.set(button.dataset.themeChoice)));
    dom.exportBtn.addEventListener('click', exportBackup);
    dom.importBtn.addEventListener('click', () => dom.importFile.click());
    dom.importFile.addEventListener('change', handleImportFile);
  }

  function openSettings() {
    if (isMobile()) toggleSidebar(false);
    updateThemeButton();
    const prompts = Store.getPrompts().length;
    const categories = Store.getCategories().length;
    dom.storageSummary.textContent = `${prompts} ${prompts === 1 ? 'prompt' : 'prompts'} · ${categories} categories · ${formatBytes(Store.getStorageSize())} used`;
    showDialog(dom.settingsDialog);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function exportBackup() {
    try {
      const backup = Store.createBackup();
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = h('a', { href: url, download: `promptvault-backup-${localDateStamp()}.json` });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Backup exported');
    } catch (error) {
      console.error(error);
      toast('Could not export backup', 'error');
    }
  }

  function localDateStamp() {
    const date = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  async function handleImportFile() {
    const file = dom.importFile.files && dom.importFile.files[0];
    dom.importFile.value = '';
    if (!file) return;

    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch (_) {
      toast('That file is not valid JSON', 'error');
      return;
    }

    const result = Store.validateBackup(parsed);
    if (!result.valid) {
      toast(result.error, 'error');
      return;
    }

    const current = Store.getPrompts().length;
    const ok = await confirmDialog({
      title: 'Import this backup?',
      message: `This replaces your current ${current} ${current === 1 ? 'prompt' : 'prompts'} with ${result.prompts.length} ${result.prompts.length === 1 ? 'prompt' : 'prompts'} and ${result.categories.length} categories from the backup. This cannot be undone.`,
      confirmLabel: 'Import',
      danger: true,
    });
    if (!ok) return;

    try {
      Store.restoreBackup(parsed);
    } catch (error) {
      toast(error.message || 'Import failed', 'error');
      return;
    }
    Filters.set({ view: 'all', category: null, favoritesOnly: false, query: '' });
    closeDialog(dom.settingsDialog);
    render();
    toast('Backup imported');
  }

  /* ------------------------------------------------------------------ */
  /* Context menu                                                        */
  /* ------------------------------------------------------------------ */

  function openMenu(anchor, items) {
    const reopen = ui.menuAnchor === anchor;
    closeMenu();
    if (reopen) return; // second click on the same button toggles the menu closed
    ui.menuAnchor = anchor;
    const menu = dom.menu;
    const buttons = [];

    menu.replaceChildren(
      ...items.map((item) => {
        if (item === 'divider') return h('div', { class: 'menu-divider', role: 'separator' });
        const button = h(
          'button',
          { type: 'button', class: `menu-item${item.danger ? ' is-danger' : ''}`, role: 'menuitem', tabindex: '-1' },
          icon(item.icon),
          h('span', null, item.label),
        );
        button.addEventListener('click', () => {
          closeMenu();
          item.action();
        });
        buttons.push(button);
        return button;
      }),
    );

    // Keep the menu interactive when opened from inside a modal dialog.
    const host = anchor.closest('dialog[open]') || document.body;
    if (menu.parentElement !== host) host.append(menu);

    menu.hidden = false;
    positionMenu(menu, anchor);
    anchor.setAttribute('aria-expanded', 'true');
    if (buttons[0]) buttons[0].focus();

    const onPointerDown = (event) => {
      if (!menu.contains(event.target) && !anchor.contains(event.target)) closeMenu();
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeMenu();
        anchor.focus();
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const index = buttons.indexOf(document.activeElement);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const next = buttons[(index + delta + buttons.length) % buttons.length];
        if (next) next.focus();
      }
      if (event.key === 'Tab') closeMenu();
    };
    const onLayoutChange = () => closeMenu();

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onLayoutChange);
    window.addEventListener('scroll', onLayoutChange, true);

    ui.menuCleanup = () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onLayoutChange);
      window.removeEventListener('scroll', onLayoutChange, true);
      anchor.setAttribute('aria-expanded', 'false');
      ui.menuAnchor = null;
    };
  }

  function positionMenu(menu, anchor) {
    const rect = anchor.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const { offsetWidth: width, offsetHeight: height } = menu;
    let left = rect.right - width;
    let top = rect.bottom + gap;
    if (left < margin) left = Math.min(rect.left, window.innerWidth - width - margin);
    if (top + height > window.innerHeight - margin) top = Math.max(margin, rect.top - height - gap);
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  function closeMenu() {
    if (ui.menuCleanup) {
      ui.menuCleanup();
      ui.menuCleanup = null;
    }
    dom.menu.hidden = true;
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */

  function toast(message, type = 'success') {
    const iconName = type === 'error' ? 'alert' : 'check';
    const el = h('div', { class: `toast toast--${type}`, role: 'status' }, icon(iconName), h('span', null, message));
    while (dom.toasts.children.length >= MAX_TOASTS) dom.toasts.firstElementChild.remove();
    dom.toasts.append(el);
    raiseToasts();
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      el.classList.add('is-leaving');
      el.addEventListener('transitionend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400);
    }, TOAST_DURATION);
  }

  /** Re-promote the toast layer above any open dialog (Popover API when available). */
  function raiseToasts() {
    const el = dom.toasts;
    if (typeof el.showPopover !== 'function') return;
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      el.showPopover();
    } catch (_) {
      /* ignore — falls back to a normal fixed element */
    }
  }

  /* ------------------------------------------------------------------ */
  /* Clipboard                                                           */
  /* ------------------------------------------------------------------ */

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      /* fall through to the legacy path */
    }
    const host = document.querySelector('dialog[open]') || document.body;
    const textarea = h('textarea', { class: 'visually-hidden', 'aria-hidden': 'true', readonly: true });
    textarea.value = text;
    host.append(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    textarea.remove();
    return ok;
  }

  /* ------------------------------------------------------------------ */
  /* Global events                                                       */
  /* ------------------------------------------------------------------ */

  function bindGlobal() {
    document.addEventListener('keydown', handleShortcut);

    // Keep tabs in sync when data changes elsewhere.
    window.addEventListener('storage', (event) => {
      if (event.key && event.key.startsWith('promptVault_')) render();
    });

    window.matchMedia(MOBILE_QUERY).addEventListener('change', (event) => {
      if (!event.matches) toggleSidebar(false);
    });
  }

  function handleShortcut(event) {
    const mod = event.metaKey || event.ctrlKey;
    const key = (event.key || '').toLowerCase();
    const dialogOpen = Boolean(document.querySelector('dialog[open]'));

    if (mod && !event.shiftKey && !event.altKey && key === 'k') {
      if (dialogOpen) return;
      event.preventDefault();
      focusSearch();
      return;
    }
    if (mod && !event.shiftKey && !event.altKey && key === 'n') {
      if (dialogOpen) return;
      event.preventDefault();
      openPromptForm();
      return;
    }
    if (event.key === 'Escape' && !dialogOpen && dom.body.classList.contains('sidebar-open')) {
      toggleSidebar(false);
    }
  }

  return Object.freeze({ init, render, toast });
})();

document.addEventListener('DOMContentLoaded', App.init);
