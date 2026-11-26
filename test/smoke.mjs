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

const source = readFileSync(new URL('../todo-queue/client.js', import.meta.url), 'utf8');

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

assert.equal(captured.id, '@local/todo-queue', 'module id is the package name');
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
  ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'remote', 'remote.session', 'sessions'],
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
  Object.keys(dictionaries[0].dicts.en).length,
  Object.keys(dictionaries[0].dicts.zh).length,
  'zh and en dictionaries carry the same keys',
);

assert.equal(tabDefinitions.length, 1, 'one sidebar tab type registered');
const tab = tabDefinitions[0];
assert.equal(tab.id, '@local/todo-queue');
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
assert.equal(slotRegistrations[0].options.key, '@local/todo-queue');
assert.equal(slotRegistrations[0].options.locale, 'todoQueue');
assert.equal(slotRegistrations[1].options.name, 'sidebar.right.pane.tab.title');
assert.equal(slotRegistrations[1].options.key, '@local/todo-queue');
assert.equal(slotRegistrations[1].options.locale, undefined, 'the title reads the captured title through useTabInfo');
assert.equal(slotRegistrations[2].options.name, 'conversation.session.header.actions');
assert.equal(slotRegistrations[2].options.id, 'todo-queue');
assert.equal(typeof slotRegistrations[0].component, 'function');
assert.equal(typeof slotRegistrations[1].component, 'function');
assert.equal(typeof slotRegistrations[2].component, 'function');
assert.equal(typeof tab.guide[0].icon, 'function', 'the guide card carries an icon component');

console.log('smoke: ok —', tab.kind, 'tab,', slotRegistrations.length, 'slot registrations');
