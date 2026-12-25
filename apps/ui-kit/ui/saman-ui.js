// saman UI kit: the components of saman for an app's page, as plain DOM. No dependencies, no build step.
// Copy saman-ui.js and saman-ui.css into your package next to bridge.js. See docs/ui.md.
//
// Every component returns an element. Text is always set as text, never as markup, so values from
// saman or from your server can be passed straight in.

// --- theme ------------------------------------------------------------------------------------

/** saman's own accent colours. For these the stylesheet has hand-tuned tokens, selected by `data-app`. */
const PRODUCT_ACCENTS = {
  '#0c66e4': '', '#579dff': '',
  '#6e5dc6': 'home', '#9f8fef': 'home',
  '#1f845a': 'wiki', '#4bce97': 'wiki',
  '#c25100': 'assets', '#fea362': 'assets',
};

const ACCENT_TOKENS = [
  '--accent', '--accent-hover', '--accent-foreground', '--accent-soft', '--accent-soft-hover',
  '--accent-soft-foreground', '--field-border-focus', '--focus',
];

function parseHex(color) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(color).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The tokens for an instance's own accent colour, derived as saman derives them. `null` for anything but #RRGGBB. */
export function accentVars(color) {
  const base = parseHex(color);
  if (!base) return null;
  const hex = toHex(base);
  const hover = toHex(base.map((v) => v * 0.85));
  return {
    '--accent': hex,
    '--accent-hover': hover,
    '--accent-foreground': luminance(base) > 0.45 ? '#172b4d' : '#ffffff',
    '--accent-soft': `color-mix(in srgb, ${hex} 10%, var(--background))`,
    '--accent-soft-hover': `color-mix(in srgb, ${hex} 20%, var(--background))`,
    '--accent-soft-foreground': hover,
    '--field-border-focus': hex,
    '--focus': hex,
  };
}

/** Makes the page look like the work around it: `applyTheme(context.theme)`. */
export function applyTheme({ mode, accent } = {}, doc = document) {
  const root = doc.documentElement;
  const dark = mode === 'dark';
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  // Must match saman's, or the browser paints a white box behind a transparent dark frame.
  root.style.colorScheme = dark ? 'dark' : 'light';

  for (const name of ACCENT_TOKENS) root.style.removeProperty(name);
  const app = PRODUCT_ACCENTS[String(accent).trim().toLowerCase()];
  if (app) root.setAttribute('data-app', app);
  else root.removeAttribute('data-app');
  if (app === undefined) {
    for (const [name, value] of Object.entries(accentVars(accent) ?? {})) root.style.setProperty(name, value);
  }
}

/** Keeps the frame as high as the page's content. The manifest's `height` is the most saman allows. */
export function autoResize(bridge, element = document.body) {
  let last = 0;
  const observer = new ResizeObserver(() => {
    // 2px of slack for a work that draws a border around the frame.
    const height = Math.ceil(element.getBoundingClientRect().height) + 2;
    if (height === last) return;
    last = height;
    bridge.resize(height).catch(() => {});
  });
  observer.observe(element);
  return () => observer.disconnect();
}

/**
 * The start of every page: reads the context, applies the theme, follows its changes and sizes the
 * frame. Render your page, then call `bridge.ready()`.
 */
export async function mount(bridge) {
  const context = await bridge.context();
  applyTheme(context.theme);
  document.documentElement.lang = context.locale;
  bridge.on('theme.changed', (theme) => applyTheme(theme));
  autoResize(bridge);
  return context;
}

// --- elements ---------------------------------------------------------------------------------

const SVG = 'http://www.w3.org/2000/svg';
let ids = 0;
const nextId = () => `wui-${++ids}`;
const classes = (...list) => list.filter(Boolean).join(' ');

/** An element: `h('p', { class: 'wui-text', onclick }, 'Hello', child)`. Strings become text. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith('on') && typeof value === 'function') el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value === true ? '' : String(value));
  }
  el.append(...children.flat().filter((c) => c !== undefined && c !== null && c !== false));
  return el;
}

function svg(tag, attrs, ...children) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  el.append(...children);
  return el;
}

// --- layout -----------------------------------------------------------------------------------

export const stack = (...children) => h('div', { class: 'wui-stack' }, children);
export const row = (...children) => h('div', { class: 'wui-row' }, children);
export const grid = (...children) => h('div', { class: 'wui-grid' }, children);
export const heading = (text) => h('h1', { class: 'wui-title' }, text);
export const eyebrow = (text) => h('div', { class: 'eyebrow' }, text);
export const text = (content, { muted = false } = {}) =>
  h('p', { class: classes('wui-text', muted && 'wui-muted') }, content);

// --- components -------------------------------------------------------------------------------

export function spinner({ size = 'md', color = 'accent', label = 'Loading' } = {}) {
  const icon = svg(
    'svg',
    { viewBox: '0 0 24 24', fill: 'none', class: 'wui-spinner-icon', 'data-slot': 'spinner-icon' },
    svg('path', { d: 'M12 3a9 9 0 1 0 9 9', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' }),
  );
  return h('span', { class: `spinner spinner--${size} spinner--${color}`, role: 'status', 'aria-label': label }, icon);
}

/**
 * `variant`: primary, secondary, tertiary, outline, ghost, danger, danger-soft. `size`: sm, md, lg.
 * An `onClick` that returns a promise keeps the button busy until it settles.
 */
export function button({ label, variant = 'primary', size = 'md', onClick, disabled = false, fullWidth = false } = {}) {
  const el = h(
    'button',
    {
      type: 'button',
      class: classes('button', `button--${variant}`, `button--${size}`, fullWidth && 'button--full-width'),
      disabled,
    },
    label,
  );
  if (onClick) {
    el.addEventListener('click', async (event) => {
      if (el.hasAttribute('data-pending')) return;
      const result = onClick(event);
      if (typeof result?.then !== 'function') return;
      const busy = spinner({ size: 'sm', color: 'current' });
      el.setAttribute('data-pending', 'true');
      el.setAttribute('aria-busy', 'true');
      el.prepend(busy);
      try {
        await result;
      } finally {
        busy.remove();
        el.removeAttribute('data-pending');
        el.removeAttribute('aria-busy');
      }
    });
  }
  return el;
}

/** Looks like a link; does what you say (a page cannot open addresses, use `bridge.navigate`). */
export const link = ({ label, onClick }) => h('button', { type: 'button', class: 'link', onclick: onClick }, label);

function field(label, control, description) {
  const id = nextId();
  control.id = id;
  const hint = description ? h('span', { class: 'description', id: `${id}-hint`, 'data-slot': 'description' }, description) : null;
  if (hint) control.setAttribute('aria-describedby', hint.id);
  const el = h('div', { class: 'textfield textfield--full-width' }, h('label', { class: 'label', for: id }, label), control, hint);
  el.input = control;
  Object.defineProperty(el, 'value', { get: () => control.value, set: (v) => (control.value = v) });
  return el;
}

/** The returned element has `.value` and `.input`. */
export function textField({ label, value = '', placeholder, description, multiline = false, type = 'text', rows = 4, onInput } = {}) {
  const control = multiline
    ? h('textarea', { class: 'textarea textarea--primary textarea--full-width', 'data-slot': 'textarea', placeholder, rows })
    : h('input', { class: 'input input--primary input--full-width', type, placeholder });
  control.value = value;
  if (onInput) control.addEventListener('input', () => onInput(control.value));
  return field(label, control, description);
}

/** `options`: strings or `{ value, label }`. */
export function select({ label, options, value, description, onChange } = {}) {
  const control = h(
    'select',
    { class: 'input input--primary input--full-width' },
    options.map((o) => {
      const { value: v, label: l } = typeof o === 'string' ? { value: o, label: o } : o;
      return h('option', { value: v }, l);
    }),
  );
  if (value !== undefined) control.value = value;
  if (onChange) control.addEventListener('change', () => onChange(control.value));
  return field(label, control, description);
}

function toggle(kind, { label, checked = false, onChange, disabled = false }, control) {
  const input = h('input', { type: 'checkbox', class: 'wui-hidden-input', disabled, role: kind === 'switch' ? 'switch' : undefined });
  input.checked = checked;
  const el = h(
    'div',
    { class: classes(kind, kind === 'switch' ? 'switch--md' : 'checkbox--primary', 'wui-check'), 'data-slot': kind },
    h('label', { class: `${kind}__content`, 'data-slot': `${kind}-content` }, input, control, h('span', { class: 'label', 'data-slot': 'label' }, label)),
  );
  const sync = () => {
    if (input.disabled) el.setAttribute('data-disabled', 'true');
    else el.removeAttribute('data-disabled');
    if (input.checked) el.setAttribute('data-selected', 'true');
    else el.removeAttribute('data-selected');
  };
  input.addEventListener('change', () => {
    sync();
    onChange?.(input.checked);
  });
  sync();
  el.input = input;
  return el;
}

export function checkbox(options) {
  const mark = svg(
    'svg',
    { viewBox: '0 0 17 18', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'data-slot': 'checkbox-default-indicator--checkmark', 'aria-hidden': 'true' },
    svg('polyline', { points: '1 9 7 14 15 4' }),
  );
  const control = h('span', { class: 'checkbox__control', 'data-slot': 'checkbox-control' }, h('span', { class: 'checkbox__indicator', 'data-slot': 'checkbox-indicator' }, mark));
  // Unticked, the mark is not drawn at all.
  const el = toggle('checkbox', options, control);
  const show = () => (mark.style.visibility = el.input.checked ? 'visible' : 'hidden');
  el.input.addEventListener('change', show);
  show();
  return el;
}

export function switchToggle(options) {
  const control = h('span', { class: 'switch__control', 'data-slot': 'switch-control' }, h('span', { class: 'switch__thumb', 'data-slot': 'switch-thumb' }));
  return toggle('switch', options, control);
}

export function card({ title, description, content, footer } = {}) {
  return h(
    'section',
    { class: 'card card--default' },
    (title || description) &&
      h('header', { class: 'card__header' }, title && h('h2', { class: 'card__title' }, title), description && h('p', { class: 'card__description' }, description)),
    content && h('div', { class: 'card__content' }, content),
    footer && h('footer', { class: 'card__footer' }, footer),
  );
}

/** `color`: default, accent, success, warning, danger. `variant`: primary, secondary, soft, tertiary. */
export function chip({ label, color = 'default', variant = 'soft', size = 'md' }) {
  return h('span', { class: `chip chip--${color} chip--${variant} chip--${size}` }, h('span', { class: 'chip__label' }, label));
}

/** `status`: default, accent, success, warning, danger. */
export function alert({ status = 'default', title, description }) {
  return h(
    'div',
    { class: `alert alert--${status}`, role: status === 'danger' ? 'alert' : 'status' },
    h('div', { class: 'alert__content' }, title && h('p', { class: 'alert__title' }, title), description && h('p', { class: 'alert__description' }, description)),
  );
}

/** `columns`: headings. `rows`: arrays of text or elements. */
export function table({ label, columns, rows }) {
  return h(
    'div',
    { class: 'table-root table-root--primary' },
    h(
      'div',
      { class: 'table__scroll-container' },
      h(
        'table',
        { class: 'table__content', 'aria-label': label },
        h('thead', { class: 'table__header' }, h('tr', {}, columns.map((c) => h('th', { class: 'table__column', scope: 'col' }, c)))),
        h('tbody', { class: 'table__body' }, rows.map((cells) => h('tr', { class: 'table__row' }, cells.map((c) => h('td', { class: 'table__cell' }, c))))),
      ),
    ),
  );
}
