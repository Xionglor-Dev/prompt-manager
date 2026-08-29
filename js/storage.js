/**
 * storage.js — the single source of truth for everything persisted in
 * localStorage. No other module reads or writes localStorage directly.
 */
const Store = (() => {
  'use strict';

  const KEYS = Object.freeze({
    prompts: 'promptVault_prompts',
    categories: 'promptVault_categories',
    settings: 'promptVault_settings',
  });

  const DEFAULT_CATEGORIES = Object.freeze(['Coding', 'Design', 'Writing', 'Study', 'AI', 'Other']);
  const FALLBACK_CATEGORY = 'Other';
  const PLATFORMS = Object.freeze(['ChatGPT', 'Claude', 'Gemini', 'Midjourney', 'Other']);
  const DEFAULT_SETTINGS = Object.freeze({ theme: null, layout: 'grid', sort: 'newest' });
  const BACKUP_VERSION = 1;
  const MAX_CATEGORY_LENGTH = 30;
  const MAX_TAG_LENGTH = 30;

  /* ------------------------------------------------------------------ */
  /* Low-level helpers                                                   */
  /* ------------------------------------------------------------------ */

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      console.warn(`PromptVault: could not read "${key}"`, error);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`PromptVault: could not write "${key}"`, error);
      return false;
    }
  }

  function now() {
    return new Date().toISOString();
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    // Fallback: RFC4122-ish v4 using getRandomValues (or Math.random as a last resort)
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  const asString = (value) => (typeof value === 'string' ? value : '');
  const asDate = (value) => (typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null);
  const sameName = (a, b) => asString(a).trim().toLowerCase() === asString(b).trim().toLowerCase();

  function normalizeTags(tags) {
    if (!Array.isArray(tags)) return [];
    const seen = new Set();
    const result = [];
    for (const raw of tags) {
      const tag = asString(raw).trim().replace(/^#+/, '').slice(0, MAX_TAG_LENGTH);
      const key = tag.toLowerCase();
      if (!tag || seen.has(key)) continue;
      seen.add(key);
      result.push(tag);
    }
    return result;
  }

  /** Coerce any object into a well-formed prompt with every field present. */
  function normalizePrompt(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const createdAt = asDate(source.createdAt) || now();
    return {
      id: asString(source.id) || generateId(),
      title: asString(source.title).trim(),
      description: asString(source.description).trim(),
      content: asString(source.content),
      category: asString(source.category).trim() || FALLBACK_CATEGORY,
      platform: PLATFORMS.includes(source.platform) ? source.platform : 'Other',
      tags: normalizeTags(source.tags),
      favorite: source.favorite === true,
      notes: asString(source.notes),
      createdAt,
      updatedAt: asDate(source.updatedAt) || createdAt,
      lastOpenedAt: asDate(source.lastOpenedAt),
    };
  }

  function normalizeCategories(list) {
    const result = [];
    const source = Array.isArray(list) ? list : [];
    for (const raw of source) {
      const name = asString(raw).trim().slice(0, MAX_CATEGORY_LENGTH);
      if (!name || result.some((existing) => sameName(existing, name))) continue;
      result.push(name);
    }
    if (!result.some((name) => sameName(name, FALLBACK_CATEGORY))) result.push(FALLBACK_CATEGORY);
    return result;
  }

  /* ------------------------------------------------------------------ */
  /* Prompts                                                             */
  /* ------------------------------------------------------------------ */

  function getPrompts() {
    const list = read(KEYS.prompts, []);
    return Array.isArray(list) ? list.map(normalizePrompt) : [];
  }

  function savePrompts(prompts) {
    return write(KEYS.prompts, prompts);
  }

  function getPrompt(id) {
    return getPrompts().find((prompt) => prompt.id === id) || null;
  }

  function addPrompt(data) {
    const timestamp = now();
    const prompt = normalizePrompt({
      ...data,
      id: generateId(),
      createdAt: timestamp,
      updatedAt: timestamp,
      lastOpenedAt: null,
    });
    const prompts = getPrompts();
    prompts.push(prompt);
    savePrompts(prompts);
    return prompt;
  }

  /** Apply changes without touching updatedAt (favorite toggles, open tracking). */
  function patchPrompt(id, changes) {
    const prompts = getPrompts();
    const index = prompts.findIndex((prompt) => prompt.id === id);
    if (index === -1) return null;
    const updated = normalizePrompt({ ...prompts[index], ...changes, id, createdAt: prompts[index].createdAt });
    prompts[index] = updated;
    savePrompts(prompts);
    return updated;
  }

  /** Content edit: preserves id/createdAt and bumps updatedAt. */
  function updatePrompt(id, changes) {
    return patchPrompt(id, { ...changes, updatedAt: now() });
  }

  function deletePrompt(id) {
    const prompts = getPrompts();
    const remaining = prompts.filter((prompt) => prompt.id !== id);
    if (remaining.length === prompts.length) return false;
    savePrompts(remaining);
    return true;
  }

  /** Returns the new favorite state, or null if the prompt does not exist. */
  function toggleFavorite(id) {
    const prompt = getPrompt(id);
    if (!prompt) return null;
    const favorite = !prompt.favorite;
    patchPrompt(id, { favorite });
    return favorite;
  }

  function markOpened(id) {
    return patchPrompt(id, { lastOpenedAt: now() });
  }

  /* ------------------------------------------------------------------ */
  /* Categories                                                          */
  /* ------------------------------------------------------------------ */

  function getCategories() {
    const stored = read(KEYS.categories, null);
    if (!Array.isArray(stored) || stored.length === 0) {
      saveCategories([...DEFAULT_CATEGORIES]);
      return [...DEFAULT_CATEGORIES];
    }
    return normalizeCategories(stored);
  }

  function saveCategories(categories) {
    return write(KEYS.categories, normalizeCategories(categories));
  }

  function findCategory(name) {
    return getCategories().find((existing) => sameName(existing, name)) || null;
  }

  function validateCategoryName(name, { current = null } = {}) {
    const trimmed = asString(name).trim();
    if (!trimmed) return 'Please enter a category name.';
    if (trimmed.length > MAX_CATEGORY_LENGTH) return `Keep it under ${MAX_CATEGORY_LENGTH} characters.`;
    const existing = findCategory(trimmed);
    if (existing && !(current && sameName(existing, current))) return `"${existing}" already exists.`;
    return null;
  }

  function addCategory(name) {
    const error = validateCategoryName(name);
    if (error) return { ok: false, error };
    const clean = asString(name).trim();
    const categories = getCategories();
    // Keep the fallback category last so it stays visually anchored.
    const fallbackIndex = categories.findIndex((c) => sameName(c, FALLBACK_CATEGORY));
    categories.splice(fallbackIndex === -1 ? categories.length : fallbackIndex, 0, clean);
    saveCategories(categories);
    return { ok: true, name: clean };
  }

  function renameCategory(oldName, newName) {
    const existing = findCategory(oldName);
    if (!existing) return { ok: false, error: 'Category not found.' };
    if (sameName(existing, FALLBACK_CATEGORY)) return { ok: false, error: `"${FALLBACK_CATEGORY}" cannot be renamed.` };
    const error = validateCategoryName(newName, { current: existing });
    if (error) return { ok: false, error };
    const clean = asString(newName).trim();
    saveCategories(getCategories().map((c) => (c === existing ? clean : c)));
    const prompts = getPrompts();
    let moved = 0;
    for (const prompt of prompts) {
      if (prompt.category === existing) {
        prompt.category = clean;
        moved += 1;
      }
    }
    if (moved) savePrompts(prompts);
    return { ok: true, name: clean, moved };
  }

  /** Deletes a category and moves its prompts to the fallback category. */
  function deleteCategory(name) {
    const existing = findCategory(name);
    if (!existing) return { ok: false, error: 'Category not found.' };
    if (sameName(existing, FALLBACK_CATEGORY)) return { ok: false, error: `"${FALLBACK_CATEGORY}" cannot be deleted.` };
    saveCategories(getCategories().filter((c) => c !== existing));
    const prompts = getPrompts();
    let moved = 0;
    for (const prompt of prompts) {
      if (prompt.category === existing) {
        prompt.category = FALLBACK_CATEGORY;
        moved += 1;
      }
    }
    if (moved) savePrompts(prompts);
    return { ok: true, moved };
  }

  function countByCategory(prompts = getPrompts()) {
    const counts = {};
    for (const prompt of prompts) counts[prompt.category] = (counts[prompt.category] || 0) + 1;
    return counts;
  }

  /* ------------------------------------------------------------------ */
  /* Settings                                                            */
  /* ------------------------------------------------------------------ */

  function getSettings() {
    const stored = read(KEYS.settings, {});
    return { ...DEFAULT_SETTINGS, ...(stored && typeof stored === 'object' ? stored : {}) };
  }

  function saveSettings(patch) {
    const next = { ...getSettings(), ...patch };
    write(KEYS.settings, next);
    return next;
  }

  /* ------------------------------------------------------------------ */
  /* Backup / restore                                                    */
  /* ------------------------------------------------------------------ */

  function createBackup() {
    return {
      version: BACKUP_VERSION,
      exportedAt: now(),
      prompts: getPrompts(),
      categories: getCategories(),
    };
  }

  /**
   * Validates a parsed backup object. Returns { valid, error } or
   * { valid: true, prompts, categories } with normalized data.
   */
  function validateBackup(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { valid: false, error: 'This file is not a PromptVault backup.' };
    }
    if (!Array.isArray(data.prompts)) {
      return { valid: false, error: 'The backup is missing its "prompts" list.' };
    }
    if (data.categories !== undefined && !Array.isArray(data.categories)) {
      return { valid: false, error: 'The backup "categories" field must be a list.' };
    }
    if (data.version !== undefined && Number(data.version) > BACKUP_VERSION) {
      return { valid: false, error: 'This backup was created by a newer version of PromptVault.' };
    }
    const badIndex = data.prompts.findIndex(
      (p) => !p || typeof p !== 'object' || typeof p.title !== 'string' || typeof p.content !== 'string',
    );
    if (badIndex !== -1) {
      return { valid: false, error: `Prompt #${badIndex + 1} is missing a title or content.` };
    }

    const seenIds = new Set();
    const prompts = data.prompts.map((raw) => {
      const prompt = normalizePrompt(raw);
      if (seenIds.has(prompt.id)) prompt.id = generateId();
      seenIds.add(prompt.id);
      return prompt;
    });
    const categories = normalizeCategories([
      ...(Array.isArray(data.categories) && data.categories.length ? data.categories : DEFAULT_CATEGORIES),
      ...prompts.map((p) => p.category),
    ]);
    return { valid: true, prompts, categories };
  }

  function restoreBackup(data) {
    const result = validateBackup(data);
    if (!result.valid) throw new Error(result.error);
    saveCategories(result.categories);
    savePrompts(result.prompts);
    return result;
  }

  /** Approximate bytes used by PromptVault keys. */
  function getStorageSize() {
    let bytes = 0;
    for (const key of Object.values(KEYS)) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) bytes += raw.length * 2;
      } catch (_) {
        /* ignore */
      }
    }
    return bytes;
  }

  return Object.freeze({
    KEYS,
    DEFAULT_CATEGORIES,
    FALLBACK_CATEGORY,
    PLATFORMS,
    MAX_CATEGORY_LENGTH,
    generateId,
    normalizePrompt,
    getPrompts,
    savePrompts,
    getPrompt,
    addPrompt,
    updatePrompt,
    deletePrompt,
    toggleFavorite,
    markOpened,
    getCategories,
    saveCategories,
    findCategory,
    validateCategoryName,
    addCategory,
    renameCategory,
    deleteCategory,
    countByCategory,
    getSettings,
    saveSettings,
    createBackup,
    validateBackup,
    restoreBackup,
    getStorageSize,
  });
})();
