/**
 * Smoke test for the todo-queue client module: loads the browser artifact in a
 * VM with stubbed platform globals, then runs `apply` against a fake Cordis
 * context and asserts the registrations it makes. This verifies module shape,
 * copy dictionaries, and slot wiring without a browser.
 *
 * Run: node test/smoke.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

const storage = new Map();
const styles = [];
let captured;

const window = {
  __ModuleLoader__: {
    load(spec) {
      captured = spec;
    },
  },
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => {
      storage.set(key, String(value));
    },
  },
  crypto: { randomUUID: () => 'id-' + Math.random().toString(36).slice(2) },
  addEventListener() {},
  removeEventListener() {},
};

const document = {
  createElement: () => ({
    setAttribute() {},
    remove() {},
    textContent: '',
  }),
  head: {
    appendChild: (element) => styles.push(element.textContent),
  },
};

vm.runInNewContext(source, { window, document, Intl, console });

assert.equal(captured.id, packageJson.name, 'module id is the package name');
assert.equal(typeof captured.factory, 'function', 'factory is exported');

const React = {
  createElement: () => null,
  useState: () => [undefined, () => {}],
  useEffect: () => {},
  useRef: () => ({ current: undefined }),
  useSyncExternalStore: () => ({ items: [] }),
};
const require = (id) => {
  if (id === 'react') return React;
  throw new Error('unexpected require: ' + id);
};

const plugin = captured.factory(require);
assert.deepEqual(
  Array.from(plugin.inject),
  ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'remote', 'remote:session', 'sessions'],
  'inject list names the services the panel needs',
);
assert.equal(typeof plugin.apply, 'function', 'apply is exported');

const effects = [];
const tabDefinitions = [];
const slotRegistrations = [];
const dictionaries = [];
const injections = [];
let openedKinds = [];

const ctx = {
  effect(fn) {
    effects.push(fn);
    const disposer = fn();
    return typeof disposer === 'function' ? disposer : () => {};
  },
  locale: {
    register(ns, dicts) {
      dictionaries.push({ ns, dicts });
      return () => {};
    },
    bind() {
      return (key, params) => {
        if (params === undefined) return key;
        return key + JSON.stringify(params);
      };
    },
  },
  sidebarRightTabs: {
    register(definition) {
      tabDefinitions.push(definition);
      return () => {};
    },
  },
  sidebarRight: {
    openTab(kind) {
      openedKinds.push(kind);
    },
  },
  slots: {
    inject(name, callback) {
      injections.push(name);
      callback();
      return () => {};
    },
    register(options, component) {
      slotRegistrations.push({ options, component });
      return () => {};
    },
  },
  remote: {
    session: {
      prompt: () => Promise.resolve({ ok: true, value: { accepted: true } }),
    },
  },
};

plugin.apply(ctx);

assert.equal(effects.length, 4, 'dictionaries, styles, tab type, and cross-window sync are effects');
assert.ok(styles.length === 1 && styles[0].includes('.dsh-tq'), 'panel styles are installed');

assert.equal(dictionaries.length, 1, 'one namespace registered');
assert.equal(dictionaries[0].ns, 'todoQueue');
assert.equal(dictionaries[0].dicts.zh.title, '待办队列');
assert.equal(dictionaries[0].dicts.en.title, 'Task queue');
assert.equal(
  Object.keys(dictionaries[0].dicts.en).sort().join('\n'),
  Object.keys(dictionaries[0].dicts.zh).sort().join('\n'),
  'zh and en dictionaries carry the same keys',
);
assert.equal(dictionaries[0].dicts.zh['guide.description'], '收集要交给 AI 的任务，按工作区和会话整理；发送后由对应会话执行。');
assert.equal(dictionaries[0].dicts.en['row.more'], 'More actions');

assert.ok(styles[0].includes(':focus-visible'), 'interactive controls expose keyboard focus styles');
assert.ok(styles[0].includes('prefers-reduced-motion'), 'motion respects the reduced-motion preference');
assert.ok(styles[0].includes('@container'), 'narrow sidebars receive a compact layout');
assert.ok(styles[0].includes('.dsh-tq-actions'), 'secondary row actions are styled as an expandable tray');
const literalColors = Array.from(
  new Set((styles[0].match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi) ?? []).map((color) => color.toLowerCase())),
).sort();
assert.deepEqual(
  literalColors,
  ['#2563eb', '#3b82f6', '#ffffff'],
  'only the explicit current-session blue palette uses literal colors',
);
assert.ok(
  styles[0].includes('--tq-blue: #2563eb;') &&
    styles[0].includes('background:var(--tq-blue); color:#ffffff;'),
  'current-session badge uses a fixed blue background with white text',
);
const runningBadgeRule = styles[0].match(/\.dsh-tq-running \{[^}]*\}/)?.[0] ?? '';
assert.ok(runningBadgeRule.includes('var(--dsw-alias-state-success-primary)'), 'running badge uses the green success token');
assert.equal(
  runningBadgeRule.includes('var(--dsw-alias-brand-primary)'),
  false,
  'running badge is not tied to the brand color',
);
assert.ok(
  /\.dsh-tq-dot \{[^}]*background:var\(--dsw-alias-state-success-primary\)/.test(styles[0]),
  'selector running dot matches the green running badge',
);

assert.equal(tabDefinitions.length, 1, 'one sidebar tab type registered');
const tab = tabDefinitions[0];
assert.equal(tab.id, packageJson.name);
assert.equal(tab.kind, 'todo-queue');
assert.equal(typeof tab.title, 'function');
assert.equal(tab.guide.length, 1, 'the guide offers one entry');
assert.equal(tab.guide[0].id, 'queue');
assert.equal(typeof tab.guide[0].description, 'function');

assert.deepEqual(injections, [
  'sidebar.right.pane.tab',
  'sidebar.right.pane.tab.title',
  'conversation.session.header.actions',
]);
assert.equal(slotRegistrations.length, 3, 'the page body, its tab title, and the header trigger are registered');
assert.equal(slotRegistrations[0].options.name, 'sidebar.right.pane.tab');
assert.equal(slotRegistrations[0].options.key, packageJson.name);
assert.equal(slotRegistrations[0].options.locale, 'todoQueue');
assert.equal(slotRegistrations[1].options.name, 'sidebar.right.pane.tab.title');
assert.equal(slotRegistrations[1].options.key, packageJson.name);
assert.equal(slotRegistrations[1].options.locale, undefined, 'the title reads the captured title through useTabInfo');
assert.equal(slotRegistrations[2].options.name, 'conversation.session.header.actions');
assert.equal(slotRegistrations[2].options.id, 'todo-queue');
assert.equal(typeof slotRegistrations[0].component, 'function');
assert.equal(typeof slotRegistrations[1].component, 'function');
assert.equal(typeof slotRegistrations[2].component, 'function');
assert.equal(typeof tab.guide[0].icon, 'function', 'the guide card carries an icon component');

console.log('smoke: ok —', tab.kind, 'tab,', slotRegistrations.length, 'slot registrations');
