/**
 * Render-level component test for todo-queue.
 *
 * It uses a tiny synchronous hook harness (no DOM, no browser, no screenshots)
 * to exercise the actual React element tree produced by the plugin: empty
 * state, grouped rows, row actions, inline editing, the session picker,
 * adding items, and send feedback. Run: node test/component.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

function createReact() {
  let harness;
  const depsChanged = (prev, next) => {
    if (prev === undefined || next === undefined) return true;
    if (prev.length !== next.length) return true;
    return prev.some((value, index) => !Object.is(value, next[index]));
  };
  const React = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      const nextProps = { ...(props ?? {}) };
      const flat = children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false);
      if (flat.length === 1) nextProps.children = flat[0];
      else if (flat.length > 1) nextProps.children = flat;
      return { type, props: nextProps };
    },
    useState(initial) {
      const slotIndex = harness.cursor++;
      if (!harness.hooks[slotIndex]) {
        harness.hooks[slotIndex] = {
          kind: 'state',
          value: typeof initial === 'function' ? initial() : initial,
        };
      }
      const slot = harness.hooks[slotIndex];
      return [
        slot.value,
        (update) => {
          const next = typeof update === 'function' ? update(slot.value) : update;
          if (Object.is(next, slot.value)) return;
          slot.value = next;
          harness.dirty = true;
        },
      ];
    },
    useRef(initial) {
      const slotIndex = harness.cursor++;
      if (!harness.hooks[slotIndex]) harness.hooks[slotIndex] = { kind: 'ref', current: initial };
      return harness.hooks[slotIndex];
    },
    useEffect(effect, deps) {
      const slotIndex = harness.cursor++;
      let slot = harness.hooks[slotIndex];
      if (!slot) {
        slot = { kind: 'effect', deps: undefined, pending: false, fn: effect, cleanup: null };
        harness.hooks[slotIndex] = slot;
      }
      if (depsChanged(slot.deps, deps)) {
        slot.deps = deps === undefined ? undefined : deps.slice();
        slot.fn = effect;
        slot.pending = true;
      }
    },
    useSyncExternalStore(_subscribe, getSnapshot) {
      return getSnapshot();
    },
  };
  return {
    React,
    setHarness(next) {
      harness = next;
    },
  };
}

function loadHarness({ items = [], hidden = [], locale = 'zh', promptImpl, currentSession = 's1' } = {}) {
  const storage = new Map();
  if (items.length > 0) storage.set('dsh.todo-queue.v1', JSON.stringify({ version: 1, items }));
  if (hidden.length > 0) storage.set('dsh.todo-queue.hidden.v1', JSON.stringify(hidden));

  const reactRuntime = createReact();
  let captured;
  let dictionary;
  let promptCalls = 0;
  const opened = [];
  const styleElements = [];

  const window = {
    __ModuleLoader__: {
      load(spec) {
        captured = spec;
      },
    },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, String(value)),
    },
    crypto: { randomUUID: () => 'id-' + Math.random().toString(36).slice(2) },
    addEventListener() {},
    removeEventListener() {},
  };
  const document = {
    createElement: () => ({
      setAttribute() {},
      remove() {
        styleElements.splice(styleElements.indexOf(this), 1);
      },
      textContent: '',
    }),
    head: {
      appendChild: (element) => styleElements.push(element),
    },
    addEventListener() {},
    removeEventListener() {},
  };

  vm.runInNewContext(source, {
    window,
    document,
    Intl,
    console,
    setTimeout,
    clearTimeout,
    Node: class Node {},
    Element: class Element {},
  });
  const React = reactRuntime.React;
  const require = (id) => {
    if (id === 'react') return React;
    throw new Error('unexpected require: ' + id);
  };
  const plugin = captured.factory(require);
  const slotRegistrations = [];
  const dictionaries = [];
  const ctx = {
    effect(fn) {
      fn();
      return () => {};
    },
    get(name) {
      if (name === 'uiWorkspace') return { openSession: (id) => opened.push(id) };
      return undefined;
    },
    locale: {
      register(namespace, dicts) {
        dictionaries.push({ namespace, dicts });
        return () => {};
      },
      bind() {
        return (key, params) => {
          let value = dictionary !== undefined && dictionary[key] !== undefined ? dictionary[key] : key;
          if (params !== undefined) {
            for (const [name, replacement] of Object.entries(params)) value = value.replaceAll('{' + name + '}', String(replacement));
          }
          return value;
        };
      },
    },
    sidebarRightTabs: { register: () => () => {} },
    sidebarRight: { openTab() {} },
    slots: {
      inject(_name, callback) {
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
        prompt(request) {
          promptCalls += 1;
          if (promptImpl !== undefined) return promptImpl(request);
          return Promise.resolve({ ok: true, value: { accepted: true } });
        },
      },
    },
  };
  plugin.apply(ctx);
  dictionary = dictionaries[0].dicts[locale];
  const panelRegistration = slotRegistrations.find((entry) => entry.options.name === 'sidebar.right.pane.tab');

  const now = Date.now();
  const sessions = {
    ids: ['s4', 's1', 's2', 's5'],
    byId: {
      s1: { displayTitle: 'Current session', running: false },
      s2: { displayTitle: 'Busy session', running: true },
      s3: { displayTitle: 'Archived session', running: false },
      s4: { displayTitle: 'Loose session', running: false },
      s5: { displayTitle: 'Hidden helper', running: false, origin: 'subagent' },
    },
  };
  const workspaces = {
    items: [
      { workspaceId: 'w1', title: 'Alpha workspace', path: 'D:\\projects\\alpha', sessionIds: ['s1', 's2', 's3'] },
      { workspaceId: 'w2', title: 'Beta workspace', path: 'D:\\projects\\beta', sessionIds: ['s4'] },
    ],
    archivedSessionIds: ['s3'],
  };
  const props = {
    sessionId: currentSession,
    t: ctx.locale.bind('todoQueue'),
    useSessions: (selector) => selector(sessions),
    useWorkspaces: (selector) => selector(workspaces),
  };

  const domByNode = new WeakMap();
  let activeDom = null;
  const findAll = (root, predicate) => {
    const found = [];
    const visit = (node) => {
      if (node === null || node === undefined || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        for (const child of node) visit(child);
        return;
      }
      if (predicate(node)) found.push(node);
      if (node.children !== undefined) visit(node.children);
    };
    visit(root);
    return found;
  };
  const byClass = (root, name) =>
    findAll(root, (node) => typeof node.type === 'string' && String(node.props.className ?? '').split(/\s+/).includes(name));
  const textOf = (node) => {
    if (node === null || node === undefined) return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(textOf).join('');
    if (node.children === undefined) return '';
    return textOf(node.children);
  };
  const domFor = (node) => {
    if (!domByNode.has(node)) {
      domByNode.set(node, {
        node,
        value: node.props.value ?? '',
        focus() {
          activeDom = this;
        },
        setSelectionRange() {},
        click() {},
        contains(other) {
          return other !== null && other !== undefined && other.node === this.node;
        },
        querySelector(selector) {
          if (selector.startsWith('.')) {
            const className = selector.slice(1);
            const target = findAll(
              this.node,
              (candidate) =>
                typeof candidate.type === 'string' &&
                String(candidate.props.className ?? '').split(/\s+/).includes(className),
            )[0];
            return target === undefined ? null : domFor(target);
          }
          if (selector === 'button') {
            const target = findAll(this.node, (candidate) => candidate.type === 'button')[0];
            return target === undefined ? null : domFor(target);
          }
          const match = selector.match(/^\[([^=]+)="([^"]+)"\]$/);
          if (!match) return null;
          const target = findAll(this.node, (candidate) => candidate.props && candidate.props[match[1]] === match[2])[0];
          return target === undefined ? null : domFor(target);
        },
        scrollIntoView() {},
      });
    }
    return domByNode.get(node);
  };
  const expand = (node) => {
    if (node === null || node === undefined || typeof node !== 'object') return node;
    if (Array.isArray(node)) return node.map(expand);
    if (node.type === React.Fragment) return expand(node.props.children);
    if (typeof node.type === 'function') return expand(node.type(node.props));
    return { type: node.type, props: node.props, children: expand(node.props.children) };
  };

  const harness = {
    hooks: [],
    cursor: 0,
    dirty: true,
    flushing: false,
    tree: null,
  };
  reactRuntime.setHarness(harness);
  const flush = () => {
    if (harness.flushing) return;
    harness.flushing = true;
    try {
      let guard = 0;
      while (harness.dirty && guard < 50) {
        guard += 1;
        harness.dirty = false;
        harness.cursor = 0;
        let element = panelRegistration.component(props);
        element = expand(element);
        harness.tree = element;
        for (const node of findAll(element, () => true)) {
          const ref = node.props ? node.props.ref : undefined;
          if (typeof ref === 'function') ref(domFor(node));
          else if (ref !== null && ref !== undefined) ref.current = domFor(node);
        }
        for (const slot of [...harness.hooks]) {
          if (slot.kind === 'effect' && slot.pending) {
            slot.pending = false;
            if (typeof slot.cleanup === 'function') slot.cleanup();
            slot.cleanup = slot.fn();
          }
        }
      }
      if (guard >= 50) throw new Error('render did not settle');
    } finally {
      harness.flushing = false;
    }
  };
  const fire = (node, eventName, event = {}) => {
    const handler = node.props[eventName];
    if (typeof handler !== 'function') throw new Error('missing handler ' + eventName + ' on ' + node.type);
    const base = {
      preventDefault() {},
      stopPropagation() {},
      nativeEvent: { isComposing: false },
    };
    return handler({
      ...base,
      ...event,
      currentTarget: domFor(node),
      target: event.target ?? domFor(node),
    });
  };
  flush();

  return {
    tree: () => harness.tree,
    flush,
    invalidate: () => {
      harness.dirty = true;
      flush();
    },
    fire,
    byClass: (name) => byClass(harness.tree, name),
    byClassWithin: (root, name) => byClass(root, name),
    textOf,
    storage,
    sessions,
    activeClass: () => (activeDom === null ? null : String(activeDom.node.props.className ?? '')),
    opened,
    now,
    promptCalls: () => promptCalls,
    dispose: () => {
      for (const slot of harness.hooks) if (slot.kind === 'effect' && typeof slot.cleanup === 'function') slot.cleanup();
    },
  };
}

// 1. Empty state: inviting, labelled composer, and no redundant zero count.
{
  const ui = loadHarness();
  assert.equal(ui.byClass('dsh-tq-empty').length, 1, 'empty state is shown');
  assert.equal(ui.byClass('dsh-tq-empty-art').length, 1, 'empty state has artwork');
  assert.equal(ui.byClass('dsh-tq-title')[0] && ui.textOf(ui.byClass('dsh-tq-title')[0]), '待办队列');
  assert.equal(ui.textOf(ui.byClass('dsh-tq-count')[0]), '从一条待办开始');
  assert.equal(ui.byClass('dsh-tq-target-label').length, 1, 'target selector has a visible label');
  assert.equal(ui.byClass('dsh-tq-add')[0].props.disabled, true, 'add is disabled for an empty draft');
  ui.dispose();
}

const now = Date.now();
const items = [
  { id: 'a', sessionId: 's1', text: 'Review pull request', done: false, createdAt: now - 1000, priority: 'high' },
  { id: 'b', sessionId: 's1', text: 'Done item', done: true, createdAt: now - 2000, doneAt: now - 500, priority: 'normal' },
  { id: 'c', sessionId: 's2', text: 'Busy task', done: false, createdAt: now - 3000, priority: 'low' },
  { id: 'd', sessionId: 's4', text: 'Loose task', done: false, createdAt: now - 4000, priority: 'normal', images: [{ id: 'im1', mediaType: 'image/png', data: 'AAAA' }] },
];

// The current-session marker follows the session passed by the host.
{
  const beta = loadHarness({ items, currentSession: 's4' });
  const currentGroups = beta.byClass('dsh-tq-group').filter((group) => group.props['data-current-session'] === 'true');
  assert.equal(currentGroups.length, 1);
  assert.equal(beta.textOf(beta.byClassWithin(currentGroups[0], 'dsh-tq-group-title')[0]), 'Loose session');
  assert.equal(beta.textOf(beta.byClassWithin(currentGroups[0], 'dsh-tq-current-tag')[0]), '当前会话');
  assert.equal(beta.byClass('dsh-tq-workspace-current').length, 0, 'workspace headers are not marked as current');
  beta.dispose();
}
{
  const unassigned = loadHarness({
    items: [{ id: 'u', sessionId: 's9', text: 'No workspace task', done: false, createdAt: now - 5000, priority: 'normal' }],
    currentSession: 's9',
  });
  assert.equal(unassigned.byClass('dsh-tq-workspace').length, 1);
  assert.equal(unassigned.byClass('dsh-tq-group')[0].props['data-current-session'], 'true');
  assert.equal(unassigned.textOf(unassigned.byClass('dsh-tq-current-tag')[0]), '当前会话');
  assert.equal(unassigned.byClass('dsh-tq-workspace-current').length, 0);
  unassigned.dispose();
}

const ui = loadHarness({ items });

// 2. Grouped queue, header summary, priority and attachments.
assert.equal(ui.byClass('dsh-tq-workspace').length, 2, 'two workspaces with items are shown');
assert.equal(ui.byClass('dsh-tq-group').length, 3, 'one session group per session with items');
assert.equal(ui.byClass('dsh-tq-row').length, 4, 'all rows render');
assert.equal(ui.textOf(ui.byClass('dsh-tq-count')[0]), '3 条未完成 · 已完成 1');
assert.ok(ui.byClass('dsh-tq-workspace-title').some((node) => ui.textOf(node) === 'Alpha workspace'));
assert.ok(ui.byClass('dsh-tq-workspace-path').some((node) => ui.textOf(node) === 'D:\\projects\\alpha'));
{
  const groups = ui.byClass('dsh-tq-group');
  const currentGroups = groups.filter((group) => group.props['data-current-session'] === 'true');
  assert.equal(currentGroups.length, 1, 'exactly one session is marked current');
  assert.equal(ui.textOf(ui.byClassWithin(currentGroups[0], 'dsh-tq-group-title')[0]), 'Current session');
  assert.equal(ui.textOf(ui.byClassWithin(currentGroups[0], 'dsh-tq-current-tag')[0]), '当前会话');
  assert.equal(groups.filter((group) => group.props['data-current-session'] === 'false').length, 2);
  assert.equal(ui.byClass('dsh-tq-workspace-current').length, 0);
}
assert.equal(ui.byClass('dsh-tq-running').length, 1, 'busy session has a running badge');
assert.ok(ui.byClass('dsh-tq-pri').some((node) => node.props['data-priority'] === 'high' && ui.textOf(node).includes('高')));
assert.equal(ui.byClass('dsh-tq-row')[1].props['data-done'], 'true', 'completed row is marked');
assert.equal(ui.byClass('dsh-tq-actions').length, 0, 'secondary actions stay out of the way until requested');
assert.equal(ui.byClass('dsh-tq-thumb').length, 1, 'image thumbnail renders');

// 2b. Clicking the session card or its title opens that session; nested task controls and text do not.
{
  const groups = ui.byClass('dsh-tq-group');
  const currentGroup = groups.find((group) => group.props['data-current-session'] === 'true');
  const titleButton = ui.byClassWithin(currentGroup, 'dsh-tq-group-title')[0];
  assert.equal(titleButton.type, 'button', 'session title is an accessible button');
  assert.ok(titleButton.props['aria-label'].includes('打开会话'));
  ui.fire(titleButton, 'onClick');
  assert.equal(ui.opened.at(-1), 's1', 'clicking the session title opens its session');

  const busyGroup = groups.find(
    (group) => ui.textOf(ui.byClassWithin(group, 'dsh-tq-group-title')[0]) === 'Busy session',
  );
  ui.fire(busyGroup, 'onClick', { target: { closest: () => null } });
  assert.equal(ui.opened.at(-1), 's2', 'clicking the session card opens its session');

  const before = ui.opened.length;
  ui.fire(busyGroup, 'onClick', { target: { closest: () => ({ tagName: 'BUTTON' }) } });
  assert.equal(ui.opened.length, before, 'clicks on nested controls do not navigate');

  const firstText = ui.byClass('dsh-tq-text')[0];
  let stopped = false;
  ui.fire(firstText, 'onClick', {
    stopPropagation: () => {
      stopped = true;
    },
  });
  assert.equal(stopped, true, 'task text clicks do not bubble to the session card');
  assert.equal(ui.opened.length, before, 'task text clicks do not navigate');
}

// 3. More-actions tray is keyboard-toggleable and opens edit mode.
const firstMore = ui.byClass('dsh-tq-more')[0];
ui.fire(firstMore, 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-actions').length, 1, 'more opens the action tray');
assert.equal(ui.byClass('dsh-tq-act').length, 5, 'tray carries the five secondary actions');
assert.equal(ui.byClass('dsh-tq-more')[0].props['aria-expanded'], true);
await new Promise((resolve) => setTimeout(resolve, 0));
assert.ok(ui.activeClass().includes('dsh-tq-act'), 'opening the tray moves focus to its first action');
ui.fire(ui.byClass('dsh-tq-actions')[0], 'onKeyDown', { key: 'Escape' });
ui.flush();
await new Promise((resolve) => setTimeout(resolve, 0));
assert.equal(ui.byClass('dsh-tq-actions').length, 0, 'Escape closes the tray');
assert.ok(ui.activeClass().includes('dsh-tq-more'), 'closing the tray returns focus to its trigger');

ui.fire(ui.byClass('dsh-tq-more')[0], 'onClick');
ui.flush();
const editAction = ui.byClass('dsh-tq-act').find((node) => ui.textOf(node) === '编辑');
assert.ok(editAction, 'edit action is labelled');
ui.fire(editAction, 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-edit').length, 1, 'edit opens a textarea');
assert.equal(ui.byClass('dsh-tq-edit-save').length, 1, 'edit offers an explicit save button');
assert.equal(ui.byClass('dsh-tq-edit-cancel').length, 1, 'edit offers an explicit cancel button');
ui.fire(ui.byClass('dsh-tq-edit')[0], 'onChange', { target: { value: 'Review pull request carefully' } });
ui.flush();
ui.fire(ui.byClass('dsh-tq-edit-save')[0], 'onClick');
ui.flush();
const saved = JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items;
assert.equal(saved.find((item) => item.id === 'a').text, 'Review pull request carefully', 'save persists the edited text');
assert.equal(ui.byClass('dsh-tq-edit').length, 0, 'editing mode closes after save');
await new Promise((resolve) => setTimeout(resolve, 0));
assert.ok(ui.activeClass().includes('dsh-tq-more'), 'saving returns focus to the row actions trigger');

// Cancel rolls back text-adjacent changes (priority and images), not only the draft text.
ui.fire(ui.byClass('dsh-tq-more')[0], 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-act').find((node) => ui.textOf(node) === '编辑'), 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-pri-opt').find((node) => node.props['data-priority'] === 'low'), 'onClick');
ui.flush();
assert.equal(JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items.find((item) => item.id === 'a').priority, 'low');
ui.fire(ui.byClass('dsh-tq-edit-cancel')[0], 'onClick');
ui.flush();
await new Promise((resolve) => setTimeout(resolve, 0));
assert.equal(
  JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items.find((item) => item.id === 'a').priority,
  'high',
  'cancel rolls back priority changes made during edit',
);
assert.ok(ui.activeClass().includes('dsh-tq-more'), 'cancelling edit returns focus to the row actions trigger');

// 4. Move picker searches, excludes archived/subagent sessions, and moves the row.
ui.fire(ui.byClass('dsh-tq-more')[0], 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-act').find((node) => ui.textOf(node) === '移动'), 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-move').length, 1, 'move picker opens inline');
const moveSearch = ui.byClass('dsh-tq-search').at(-1);
ui.fire(moveSearch, 'onChange', { target: { value: 'Loose' } });
ui.flush();
assert.equal(ui.byClass('dsh-tq-move-row').length, 1, 'move search narrows to one session');
assert.equal(ui.byClass('dsh-tq-move-row')[0].props.disabled, false, 'another session is selectable');
ui.fire(ui.byClass('dsh-tq-move-row')[0], 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-move').length, 0, 'move picker closes after choosing');

// Cancel also restores images removed during edit.
const looseRow = ui.byClass('dsh-tq-row').find((row) => ui.textOf(row).includes('Loose task'));
ui.fire(ui.byClassWithin(looseRow, 'dsh-tq-more')[0], 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-act').find((node) => ui.textOf(node) === '编辑'), 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-thumb-remove')[0], 'onClick');
ui.flush();
assert.equal(JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items.find((item) => item.id === 'd').images, undefined);
ui.fire(ui.byClass('dsh-tq-edit-cancel')[0], 'onClick');
ui.flush();
assert.equal(
  JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items.find((item) => item.id === 'd').images.length,
  1,
  'cancel restores images removed during edit',
);

// 5. Target picker: search, keyboard selection, focus hint.
ui.fire(ui.byClass('dsh-tq-target')[0], 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-picker').length, 1, 'target picker opens');
assert.equal(ui.byClass('dsh-tq-picker-hint').length, 1, 'picker explains its keyboard controls');
const search = ui.byClass('dsh-tq-search').at(-1);
assert.ok(search, 'picker has a search field');
const visibleBefore = ui.byClass('dsh-tq-picker-row').map(ui.textOf);
assert.ok(visibleBefore.some((text) => text.includes('Current session')));
assert.ok(!visibleBefore.some((text) => text.includes('Archived session')), 'archived session is excluded');
assert.ok(!visibleBefore.some((text) => text.includes('Hidden helper')), 'subagent session is excluded');
ui.fire(search, 'onChange', { target: { value: 'projects\\beta' } });
ui.flush();
assert.equal(ui.byClass('dsh-tq-picker-row').length, 1, 'workspace path is searchable even without summary.cwd');
assert.ok(ui.textOf(ui.byClass('dsh-tq-picker-row')[0]).includes('Loose session'));
ui.fire(search, 'onChange', { target: { value: 'Loose' } });
ui.flush();
assert.equal(ui.byClass('dsh-tq-picker-row').length, 1, 'search narrows sessions');
ui.fire(ui.byClass('dsh-tq-search').at(-1), 'onKeyDown', { key: 'Enter' });
ui.flush();
await new Promise((resolve) => setTimeout(resolve, 0));
assert.equal(ui.byClass('dsh-tq-picker').length, 0, 'Enter chooses highlighted session and closes');
assert.equal(ui.textOf(ui.byClass('dsh-tq-target-title')[0]), 'Loose session');
assert.ok(ui.activeClass().includes('dsh-tq-target'), 'choosing a target returns focus to the target trigger');

ui.fire(ui.byClass('dsh-tq-target')[0], 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-search').at(-1), 'onKeyDown', { key: 'Escape' });
ui.flush();
await new Promise((resolve) => setTimeout(resolve, 0));
assert.ok(ui.activeClass().includes('dsh-tq-target'), 'Escape returns focus to the target trigger');

// 6. Bottom composer adds into the chosen session, including priority.
ui.fire(ui.byClass('dsh-tq-input')[0], 'onChange', { target: { value: 'Draft from composer' } });
ui.flush();
const foot = ui.byClass('dsh-tq-foot')[0];
const footPriority = ui.byClassWithin(foot, 'dsh-tq-pri-pick')[0];
ui.fire(footPriority, 'onClick');
ui.flush();
ui.fire(ui.byClass('dsh-tq-add').find((node) => !node.props.disabled), 'onClick');
ui.flush();
let stored = JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items;
const added = stored.find((item) => item.text === 'Draft from composer');
assert.ok(added, 'composer adds an item');
assert.equal(added.sessionId, 's4', 'new item targets the chosen session');
assert.equal(added.priority, 'high', 'new item carries the chosen priority');
assert.equal(ui.byClass('dsh-tq-input')[0].props.value, '', 'draft clears after adding');

// 7. Inline add per session has explicit add and cancel controls.
const addTodo = ui.byClass('dsh-tq-addtodo')[0];
ui.fire(addTodo, 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-inline').length, 1, 'inline composer opens');
assert.equal(ui.byClass('dsh-tq-add').find((node) => node.props.className.includes('is-sm')).props.disabled, true);
ui.fire(ui.byClass('dsh-tq-inline-input')[0], 'onChange', { target: { value: 'Inline task' } });
ui.flush();
ui.fire(ui.byClass('dsh-tq-add').find((node) => node.props.className.includes('is-sm')), 'onClick');
ui.flush();
stored = JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items;
assert.ok(stored.some((item) => item.text === 'Inline task'), 'inline add persists');
ui.fire(ui.byClass('dsh-tq-inline-close')[0], 'onClick');
ui.flush();
await new Promise((resolve) => setTimeout(resolve, 0));
assert.equal(ui.byClass('dsh-tq-inline').length, 0, 'inline composer closes via cancel');
assert.ok(ui.activeClass().includes('dsh-tq-addtodo'), 'closing the inline composer returns focus to Add task');

// 8. Send: busy refusal is an inline alert; idle success marks done and opens the session.
const beforePrompts = ui.promptCalls();
const busyRow = ui.byClass('dsh-tq-row').find((row) => ui.textOf(row).includes('Busy task'));
const busySend = ui.byClassWithin(busyRow, 'dsh-tq-sendbtn')[0];
assert.equal(busySend.props.disabled, false, 'busy send stays focusable for its explanation');
assert.equal(busySend.props['aria-disabled'], true, 'busy send is announced as unavailable');
ui.fire(busySend, 'onClick');
ui.flush();
assert.equal(ui.byClass('dsh-tq-note').some((node) => ui.textOf(node).includes('该会话正在处理任务')), true, 'busy send shows an alert');
assert.equal(ui.promptCalls(), beforePrompts, 'busy send does not call the host');
ui.sessions.byId = { ...ui.sessions.byId, s2: { ...ui.sessions.byId.s2, running: false } };
ui.invalidate();
assert.equal(
  ui.byClass('dsh-tq-note').some((node) => ui.textOf(node).includes('该会话正在处理任务')),
  false,
  'busy alert clears when the session becomes idle',
);

const idleRow = ui.byClass('dsh-tq-row').find((row) => ui.textOf(row).includes('Loose task') && !ui.textOf(row).includes('Draft from'));
assert.ok(idleRow, 'need an idle row');
const idleId = idleRow.props['data-done'];
assert.equal(idleId, 'false');
ui.fire(ui.byClassWithin(idleRow, 'dsh-tq-sendbtn')[0], 'onClick');
await new Promise((resolve) => setTimeout(resolve, 0));
ui.flush();
assert.equal(ui.promptCalls(), beforePrompts + 1, 'idle send calls the host once');
stored = JSON.parse(ui.storage.get('dsh.todo-queue.v1')).items;
assert.equal(stored.find((item) => item.id === 'd').done, true, 'successful send marks the item done');
assert.ok(ui.opened.includes('s4'), 'successful send opens the target session');

ui.dispose();
console.log('component: ok — empty state, grouped rows, menu, edit, move, picker, add, send');
