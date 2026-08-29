/**
 * prompts.js — DOM rendering for prompt cards and the detail view, plus the
 * {{variable}} helpers. Everything user-provided is inserted as text nodes.
 */
const Prompts = (() => {
  'use strict';

  const PREVIEW_LENGTH = 150;
  const MAX_CARD_TAGS = 4;
  const VARIABLE_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------------ */
  /* Tiny DOM helpers                                                    */
  /* ------------------------------------------------------------------ */

  /** h('div', { class: 'x', 'data-id': id }, child, 'text', [more]) */
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value === null || value === undefined || value === false) continue;
        if (key === 'class') el.className = value;
        else if (key === 'dataset') Object.assign(el.dataset, value);
        else if (key === 'style' && typeof value === 'object') {
          for (const [prop, val] of Object.entries(value)) el.style.setProperty(prop, val);
        } else if (value === true) el.setAttribute(key, '');
        else el.setAttribute(key, String(value));
      }
    }
    appendChildren(el, children);
    return el;
  }

  function appendChildren(el, children) {
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
  }

  /** Inline SVG icon referencing the sprite in index.html. */
  function icon(name, extraClass = '') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', `icon icon-${name}${extraClass ? ` ${extraClass}` : ''}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#icon-${name}`);
    svg.append(use);
    return svg;
  }

  /* ------------------------------------------------------------------ */
  /* Formatting                                                          */
  /* ------------------------------------------------------------------ */

  function formatDate(iso, { withTime = false } = {}) {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const options = { month: 'short', day: 'numeric' };
    if (date.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
    if (withTime) {
      options.hour = 'numeric';
      options.minute = '2-digit';
    }
    return date.toLocaleString(undefined, options);
  }

  function preview(prompt) {
    const source = (prompt.content || '').replace(/\s+/g, ' ').trim();
    return source.length > PREVIEW_LENGTH ? `${source.slice(0, PREVIEW_LENGTH).trimEnd()}…` : source;
  }

  /* ------------------------------------------------------------------ */
  /* Variables                                                           */
  /* ------------------------------------------------------------------ */

  /** Unique {{variable}} names in order of first appearance. */
  function extractVariables(content) {
    const names = [];
    for (const match of String(content || '').matchAll(VARIABLE_RE)) {
      const name = match[1].trim();
      if (name && !names.includes(name)) names.push(name);
    }
    return names;
  }

  /** Replace variables with provided values; empty values keep the placeholder. */
  function fillVariables(content, values) {
    return String(content || '').replace(VARIABLE_RE, (match, rawName) => {
      const value = values[rawName.trim()];
      return value && value.trim() ? value : match;
    });
  }

  function variableLabel(name) {
    const spaced = name.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  }

  function variableId(name, index) {
    return `var-${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  }

  /* ------------------------------------------------------------------ */
  /* Shared fragments                                                    */
  /* ------------------------------------------------------------------ */

  function badge(category) {
    return h('span', { class: 'badge', title: category }, category);
  }

  function tagList(tags, { max = Infinity } = {}) {
    if (!tags || tags.length === 0) return null;
    const shown = tags.slice(0, max);
    const hidden = tags.length - shown.length;
    return h(
      'ul',
      { class: 'tag-list', 'aria-label': 'Tags' },
      shown.map((tag) => h('li', { class: 'tag' }, `#${tag}`)),
      hidden > 0 ? h('li', { class: 'tag tag--more', title: tags.slice(max).map((t) => `#${t}`).join(' ') }, `+${hidden}`) : null,
    );
  }

  /* ------------------------------------------------------------------ */
  /* Cards                                                               */
  /* ------------------------------------------------------------------ */

  function renderCard(prompt) {
    const favoriteLabel = prompt.favorite ? 'Remove from favorites' : 'Add to favorites';
    return h(
      'article',
      { class: 'card', 'data-id': prompt.id },
      h(
        'header',
        { class: 'card-top' },
        badge(prompt.category),
        h(
          'div',
          { class: 'card-controls' },
          h(
            'button',
            {
              type: 'button',
              class: `icon-btn star-btn${prompt.favorite ? ' is-favorite' : ''}`,
              'data-action': 'favorite',
              'aria-pressed': String(prompt.favorite),
              'aria-label': favoriteLabel,
              title: favoriteLabel,
            },
            icon('star'),
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'icon-btn',
              'data-action': 'menu',
              'aria-haspopup': 'menu',
              'aria-expanded': 'false',
              'aria-label': `More options for ${prompt.title}`,
              title: 'More options',
            },
            icon('more'),
          ),
        ),
      ),
      h(
        'div',
        { class: 'card-body' },
        h('h3', { class: 'card-title' }, h('button', { type: 'button', class: 'card-title-btn', 'data-action': 'open' }, prompt.title)),
        prompt.description ? h('p', { class: 'card-description', title: prompt.description }, prompt.description) : null,
        h('p', { class: 'card-preview' }, preview(prompt)),
      ),
      tagList(prompt.tags, { max: MAX_CARD_TAGS }),
      h(
        'footer',
        { class: 'card-footer' },
        h(
          'span',
          { class: 'card-meta' },
          h('span', null, prompt.platform),
          h('span', { class: 'sep', 'aria-hidden': 'true' }, '·'),
          h('time', { datetime: prompt.updatedAt }, `Updated ${formatDate(prompt.updatedAt)}`),
        ),
        h(
          'button',
          { type: 'button', class: 'btn btn-ghost btn-sm', 'data-action': 'copy', 'aria-label': `Copy prompt: ${prompt.title}` },
          icon('copy'),
          h('span', null, 'Copy'),
        ),
      ),
    );
  }

  function renderCards(container, prompts) {
    container.replaceChildren(...prompts.map(renderCard));
  }

  /* ------------------------------------------------------------------ */
  /* Detail view                                                         */
  /* ------------------------------------------------------------------ */

  function renderVariables(variables) {
    return h(
      'section',
      { class: 'detail-section variables', 'aria-labelledby': 'variables-heading' },
      h(
        'div',
        { class: 'section-head' },
        h('h3', { id: 'variables-heading' }, icon('braces'), 'Prompt Variables'),
        h('p', { class: 'section-hint' }, 'Fill in the values and generate a ready-to-use prompt. The saved prompt is never changed.'),
      ),
      h(
        'form',
        { id: 'variables-form', class: 'variables-form', novalidate: true },
        h(
          'div',
          { class: 'variables-grid' },
          variables.map((name, index) => {
            const id = variableId(name, index);
            return h(
              'div',
              { class: 'field' },
              h('label', { for: id }, variableLabel(name)),
              h('input', { type: 'text', id, class: 'input', 'data-variable': name, placeholder: variableLabel(name), autocomplete: 'off' }),
            );
          }),
        ),
        h(
          'div',
          { class: 'variables-actions' },
          h('button', { type: 'submit', class: 'btn btn-primary' }, icon('sparkles'), h('span', null, 'Generate Prompt')),
        ),
      ),
      h(
        'div',
        { class: 'generated', id: 'generated-output', hidden: true },
        h(
          'div',
          { class: 'section-head' },
          h('h4', null, 'Generated Prompt'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-action': 'copy-generated' }, icon('copy'), h('span', null, 'Copy')),
        ),
        h('pre', { class: 'prompt-content', id: 'generated-content', tabindex: '0' }),
      ),
    );
  }

  function dateRow(label, iso, withTime = true) {
    return h('div', null, h('dt', null, label), h('dd', null, h('time', { datetime: iso }, formatDate(iso, { withTime }))));
  }

  function renderDetail(container, prompt) {
    const variables = extractVariables(prompt.content);
    container.replaceChildren(
      h(
        'div',
        { class: 'detail' },
        h('div', { class: 'detail-meta' }, badge(prompt.category), h('span', { class: 'pill' }, icon('sparkles'), prompt.platform)),
        h('h2', { class: 'detail-title', id: 'detail-title' }, prompt.title),
        prompt.description ? h('p', { class: 'detail-description' }, prompt.description) : null,
        tagList(prompt.tags),
        h(
          'section',
          { class: 'detail-section', 'aria-labelledby': 'detail-content-heading' },
          h(
            'div',
            { class: 'section-head' },
            h('h3', { id: 'detail-content-heading' }, 'Prompt'),
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-action': 'copy' }, icon('copy'), h('span', null, 'Copy')),
          ),
          h('pre', { class: 'prompt-content', tabindex: '0' }, prompt.content),
        ),
        variables.length ? renderVariables(variables) : null,
        prompt.notes
          ? h(
              'section',
              { class: 'detail-section', 'aria-labelledby': 'detail-notes-heading' },
              h('div', { class: 'section-head' }, h('h3', { id: 'detail-notes-heading' }, 'Notes')),
              h('p', { class: 'detail-notes' }, prompt.notes),
            )
          : null,
        h(
          'dl',
          { class: 'detail-dates' },
          dateRow('Created', prompt.createdAt),
          dateRow('Updated', prompt.updatedAt),
          prompt.lastOpenedAt ? dateRow('Last opened', prompt.lastOpenedAt) : null,
        ),
      ),
    );
  }

  return Object.freeze({
    h,
    icon,
    formatDate,
    preview,
    extractVariables,
    fillVariables,
    variableLabel,
    renderCard,
    renderCards,
    renderDetail,
  });
})();
