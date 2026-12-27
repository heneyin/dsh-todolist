/**
 * Client half of the todo-queue bundle.
 *
 * A right-sidebar tab lists task prompts grouped by session. The queue is owned
 * by the browser (localStorage) so notes survive reloads. Sending one item is
 * allowed only while its target session is idle; it then calls the shipped
 * `session.prompt` Remote with `mode: 'queue'`. Nothing here duplicates Host
 * business logic.
 */
window.__ModuleLoader__.load({
  id: 'dsh-plugin-todo-queue',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** Locale namespace owned by this plugin. */
    const NS = 'todoQueue';
    /** Sidebar page kind: what `sidebarRight.openTab` names. */
    const KIND = 'todo-queue';
    /** Tab type identity, also the key its body registers under. */
    const TAB_ID = 'dsh-plugin-todo-queue';
    /**
     * Browser-local queue document. These keys predate the public package name
     * and stay stable so upgrading does not orphan an existing queue.
     */
    const STORAGE_KEY = 'dsh.todo-queue.v1';
    /** Manually hidden session groups. */
    const HIDDEN_KEY = 'dsh.todo-queue.hidden.v1';

    const zh = {
      title: '待办队列',
      open: '打开待办队列',
      count: '{count} 条未完成',
      empty: '暂无待办',
      'composer.placeholder': '写一条待办，例如：修复登录页白屏…',
      'composer.add': '加入队列',
      'composer.target': '发送到',
      'composer.hint': 'Enter 加入队列 · Shift+Enter 换行',
      'composer.busy': '当前会话正在运行，可先加入队列，稍后再发送',
      'guide.description': '收集要交给 AI 的任务，按工作区和会话整理；发送后由对应会话执行。',
      'composer.attach': '添加图片',
      'attach.label': '图片',
      'image.remove': '移除图片',
      'image.tooLarge': '图片压缩后仍超过大小限制',
      'image.limit': '每条待办最多 4 张图片',
      'image.failed': '无法读取这张图片',
      'image.full': '待办图片占用空间已满，请先删除一些图片',
      'storage.full': '浏览器存储已满，改动可能未保存',
      'inline.add': '添加待办',
      'inline.placeholder': '写一条待办，Enter 加入这个会话',
      'inline.hint': 'Enter 加入 · Shift+Enter 换行 · Esc 关闭',
      'inline.submit': '加入',
      'inline.cancel': '取消',
      'picker.placeholder': '搜索会话或工作区',
      'picker.empty': '没有匹配的会话',
      'picker.hint': '↑↓ 选择 · Enter 确认 · Esc 关闭',
      'picker.other': '未归入工作区',
      'workspace.other': '未归入工作区',
      'session.current': '当前',
      'session.currentBadge': '当前会话',
      'session.open': '打开会话',
      'session.busy': '运行中',
      'session.hide': '隐藏会话',
      'fold.session': '已折叠 {count} 条已完成',
      'hidden.summary': '已隐藏 {count} 个会话：',
      'hidden.showAll': '全部显示',
      'row.send': '发送并执行',
      'row.sending': '发送中…',
      'row.more': '更多操作',
      'row.remove': '删除',
      'action.move': '移动',
      'action.edit': '编辑',
      'action.delete': '删除',
      'meta.created': '创建 {time}',
      'meta.done': '完成 {time}',
      'time.today': '今天',
      'time.yesterday': '昨天',
      'edit.hint': 'Enter 保存 · Esc 取消',
      'edit.save': '保存',
      'edit.cancel': '取消',
      'fold.show': '展开全部（{count}）',
      'fold.hide': '收起较早项',
      'row.move': '移动到其他会话',
      'row.edit': '修改内容',
      'move.placeholder': '搜索要移动到的会话',
      'move.empty': '没有匹配的会话',
      'row.up': '上移',
      'row.down': '下移',
      'row.toggle': '标记完成或恢复',
      'row.expand': '展开全文',
      'row.collapse': '收起',
      'row.drag': '拖动排序',
      'priority.normal': '普通',
      'priority.high': '高',
      'priority.low': '低',
      'priority.cycle': '优先级：{level} · 点击切换',
      'priority.set': '设置优先级',
      clearDone: '清空已完成',
      'empty.title': '还没有待办',
      'empty.body': '把想到的任务记在下方，选好会话，之后一条条交给 AI 执行。',
      'empty.hint': 'Enter 加入队列 · 点击发送执行',
      'summary.empty': '从一条待办开始',
      'summary.done': '已完成 {count}',
      'summary.allDone': '全部完成',
      'send.failed': '发送失败',
      'send.busy': '该会话正在处理任务，稍后再发送',
      'trigger.empty': '待办队列为空',
    };

    const en = {
      title: 'Task queue',
      open: 'Open task queue',
      count: '{count} open',
      empty: 'Nothing queued',
      'composer.placeholder': 'What needs doing? e.g. fix the blank login page…',
      'composer.add': 'Add',
      'composer.target': 'Send to',
      'composer.hint': 'Enter to add · Shift+Enter for a new line',
      'composer.busy': 'This session is running. Add the task now and send it when the session is idle.',
      'guide.description': 'Collect tasks for the AI, organized by workspace and session. Send one and it runs in that session.',
      'composer.attach': 'Add image',
      'attach.label': 'Image',
      'image.remove': 'Remove image',
      'image.tooLarge': 'Image is still too large after compression',
      'image.limit': 'Up to 4 images per task',
      'image.failed': 'Could not read this image',
      'image.full': 'Image storage for the queue is full; remove some images first',
      'storage.full': 'Browser storage is full; changes may not be saved',
      'inline.add': 'Add task',
      'inline.placeholder': 'Write a task for this session, Enter to add',
      'inline.hint': 'Enter adds · Shift+Enter newline · Esc closes',
      'inline.submit': 'Add',
      'inline.cancel': 'Cancel',
      'picker.placeholder': 'Search sessions or workspaces',
      'picker.empty': 'No matching sessions',
      'picker.hint': '↑↓ to navigate · Enter to select · Esc to close',
      'picker.other': 'Other sessions',
      'workspace.other': 'Other sessions',
      'session.current': 'Current',
      'session.currentBadge': 'Current session',
      'session.open': 'Open session',
      'session.busy': 'Running',
      'session.hide': 'Hide session',
      'fold.session': 'Collapsed {count} completed',
      'hidden.summary': 'Hidden sessions ({count}):',
      'hidden.showAll': 'Show all',
      'row.send': 'Send and run',
      'row.sending': 'Sending…',
      'row.more': 'More actions',
      'row.remove': 'Delete',
      'action.move': 'Move',
      'action.edit': 'Edit',
      'action.delete': 'Delete',
      'meta.created': 'Created {time}',
      'meta.done': 'Done {time}',
      'time.today': 'Today',
      'time.yesterday': 'Yesterday',
      'edit.hint': 'Enter saves · Esc cancels',
      'edit.save': 'Save',
      'edit.cancel': 'Cancel',
      'fold.show': 'Show all ({count})',
      'fold.hide': 'Collapse older items',
      'row.edit': 'Edit task',
      'row.move': 'Move to another session',
      'move.placeholder': 'Search for the target session',
      'move.empty': 'No matching sessions',
      'row.up': 'Move up',
      'row.down': 'Move down',
      'row.toggle': 'Toggle done',
      'row.expand': 'Show full text',
      'row.collapse': 'Collapse',
      'row.drag': 'Drag to reorder',
      'priority.normal': 'Normal',
      'priority.high': 'High',
      'priority.low': 'Low',
      'priority.cycle': 'Priority: {level} · click to change',
      'priority.set': 'Set priority',
      clearDone: 'Clear done',
      'empty.title': 'No tasks yet',
      'empty.body': 'Capture the next task below, pick a session, and send it to the AI whenever you are ready.',
      'empty.hint': 'Enter to add · Click send to run',
      'summary.empty': 'Start with one task',
      'summary.done': '{count} done',
      'summary.allDone': 'All clear',
      'send.failed': 'Sending failed',
      'send.busy': 'This session is busy; send again when it is idle',
      'trigger.empty': 'Task queue is empty',
    };

    const CSS = `
.dsh-tq {
  --tq-tint: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
  --tq-tint-strong: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
  --tq-blue: #2563eb;
  --tq-blue-bright: #3b82f6;
  --tq-blue-text: color-mix(in srgb, var(--tq-blue) 62%, var(--dsw-alias-label-primary));
  display:flex; flex-direction:column; height:100%; min-height:0; box-sizing:border-box;
  padding:14px 12px 10px; gap:10px; color:var(--dsw-alias-label-primary);
  font-size:13px; line-height:1.5; container-type:inline-size;
}
.dsh-tq *, .dsh-tq *::before, .dsh-tq *::after { box-sizing:border-box; }
.dsh-tq button, .dsh-tq input, .dsh-tq textarea { font-family:inherit; }
.dsh-tq button:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.dsh-tq :where(input, textarea):focus-visible { outline:none; }
.dsh-tq-head { flex:none; display:flex; align-items:flex-start; gap:9px; padding:0 2px; }
.dsh-tq-brand { flex:none; width:30px; height:30px; display:flex; align-items:center; justify-content:center; border-radius:10px; background:var(--tq-tint); color:var(--dsw-alias-brand-primary); }
.dsh-tq-heading { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
.dsh-tq-title { font-size:14px; line-height:1.35; font-weight:650; letter-spacing:.01em; color:var(--dsw-alias-label-primary); }
.dsh-tq-count { color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.45; font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-variant-numeric:tabular-nums; }
.dsh-tq-head-actions { flex:none; display:flex; align-items:center; gap:2px; margin-top:1px; }
.dsh-tq-spacer { flex:1; }
.dsh-tq-tabtitle { display:inline-flex; align-items:center; gap:5px; min-width:0; }
.dsh-tq-tabtitle-icon { flex:none; display:flex; color:currentColor; }
.dsh-tq-tabtitle-text { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-link { flex:none; border:0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; font-weight:500; line-height:1.5; cursor:pointer; padding:3px 6px; border-radius:6px; white-space:nowrap; transition:background-color .15s, color .15s; }
.dsh-tq-link:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-composer { flex:none; display:flex; flex-direction:column; gap:8px; padding:10px; border:1px solid var(--dsw-alias-border-l1); border-radius:14px; background:var(--dsw-alias-bg-layer-1); transition:border-color .16s, box-shadow .16s; }
.dsh-tq-composer:focus-within { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 58%, var(--dsw-alias-border-l1)); box-shadow:0 0 0 3px var(--tq-tint); }
.dsh-tq-input { width:100%; min-height:54px; max-height:160px; resize:none; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:1.55; padding:0; }
.dsh-tq-input::placeholder { color:var(--dsw-alias-label-secondary); }
.dsh-tq-target-row { display:flex; align-items:center; gap:7px; min-width:0; }
.dsh-tq-target-label { flex:none; color:var(--dsw-alias-label-secondary); font-size:10.5px; font-weight:500; line-height:1.5; white-space:nowrap; }
.dsh-tq-target { flex:1; min-width:0; height:30px; display:flex; align-items:center; gap:5px; padding:0 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:11.5px; cursor:pointer; text-align:left; transition:border-color .15s, background-color .15s, box-shadow .15s; }
.dsh-tq-target:hover { border-color:var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-target[aria-expanded="true"] { border-color:var(--dsw-alias-brand-primary); background:var(--dsw-alias-bg-base); box-shadow:0 0 0 2px var(--tq-tint); }
.dsh-tq-target-ws { flex:none; max-width:42%; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-target-sep { flex:none; color:var(--dsw-alias-label-secondary); opacity:.55; }
.dsh-tq-target-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:500; }
.dsh-tq-chevron { flex:none; display:flex; color:var(--dsw-alias-label-secondary); transition:transform .16s ease; }
.dsh-tq-target[aria-expanded="true"] .dsh-tq-chevron { transform:rotate(180deg); }
.dsh-tq-picker { display:flex; flex-direction:column; border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background:var(--dsw-alias-bg-overlay); overflow:hidden; box-shadow:0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }
.dsh-tq-search-row { display:flex; align-items:center; gap:6px; padding:7px 9px; border-bottom:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.dsh-tq-search-row:focus-within { color:var(--dsw-alias-brand-primary); box-shadow:inset 0 -1px 0 var(--dsw-alias-brand-primary); }
.dsh-tq-search { flex:1; min-width:0; height:22px; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; padding:0; }
.dsh-tq-search::placeholder { color:var(--dsw-alias-label-secondary); }
.dsh-tq-picker-list { max-height:min(232px, 36vh); overflow-y:auto; display:flex; flex-direction:column; gap:3px; padding:5px; overscroll-behavior:contain; }
.dsh-tq-picker-group { display:flex; flex-direction:column; gap:1px; }
.dsh-tq-picker-group-title { padding:5px 6px 2px; font-size:10px; line-height:1.4; font-weight:600; letter-spacing:.03em; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-picker-row { display:flex; align-items:center; gap:6px; width:100%; min-height:30px; padding:5px 7px; border:0; border-radius:7px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:1.45; text-align:left; cursor:pointer; transition:background-color .12s, color .12s; }
.dsh-tq-picker-row:hover, .dsh-tq-picker-row[data-highlight="true"] { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-picker-row[data-selected="true"] { color:var(--dsw-alias-brand-primary); font-weight:600; }
.dsh-tq-picker-row-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-current-tag { flex:none; display:inline-flex; align-items:center; height:18px; padding:0 6px; border-radius:999px; background:var(--tq-blue); color:#ffffff; font-size:10px; line-height:1; font-weight:650; letter-spacing:.01em; white-space:nowrap; }
.dsh-tq-dot { flex:none; width:6px; height:6px; border-radius:999px; background:var(--dsw-alias-state-success-primary); }
.dsh-tq-picker-empty { padding:16px 10px; font-size:11.5px; line-height:1.5; color:var(--dsw-alias-label-secondary); text-align:center; }
.dsh-tq-picker-hint { padding:5px 9px; border-top:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); font-size:10px; line-height:1.45; }
.dsh-tq-foot { display:flex; align-items:center; flex-wrap:wrap; gap:4px; min-width:0; }
.dsh-tq-add { flex:none; height:30px; padding:0 12px; border:0; border-radius:9px; background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); font:inherit; font-size:12px; font-weight:600; line-height:1.4; display:inline-flex; align-items:center; justify-content:center; gap:4px; cursor:pointer; white-space:nowrap; transition:filter .14s, transform .14s, opacity .14s; }
.dsh-tq-add:hover:not(:disabled) { filter:brightness(1.07); }
.dsh-tq-add:active:not(:disabled) { transform:translateY(1px); }
.dsh-tq-add:disabled { opacity:.42; cursor:not-allowed; }
.dsh-tq-add.is-sm { height:26px; padding:0 9px; border-radius:8px; font-size:11px; }
.dsh-tq-hint { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.5; }
.dsh-tq-hint.is-warn { color:var(--dsw-alias-state-warn-primary); }
.dsh-tq-list { flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:16px; padding:1px 3px 6px 1px; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--dsw-alias-border-l2) transparent; }
.dsh-tq-workspace { display:flex; flex-direction:column; gap:7px; }
.dsh-tq-workspace-head { display:grid; grid-template-columns:24px minmax(0, 1fr) auto; align-items:center; column-gap:8px; min-width:0; padding:0 2px; }
.dsh-tq-workspace-icon { width:24px; height:24px; display:flex; align-items:center; justify-content:center; border-radius:8px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); }
.dsh-tq-workspace-info { min-width:0; display:flex; flex-direction:column; gap:0; }
.dsh-tq-workspace-title { min-width:0; font-size:12.5px; line-height:1.4; font-weight:650; color:var(--dsw-alias-label-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-workspace-path { min-width:0; font-size:10.5px; line-height:1.4; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-workspace-side { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:3px; max-width:150px; }
.dsh-tq-workspace-count { flex:none; min-width:22px; height:20px; padding:0 6px; display:inline-flex; align-items:center; justify-content:center; border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1; font-weight:600; font-variant-numeric:tabular-nums; }
.dsh-tq-sessions { display:flex; flex-direction:column; gap:9px; padding-left:10px; margin-left:4px; border-left:1px solid var(--dsw-alias-border-l1); }
.dsh-tq-group { display:flex; flex-direction:column; gap:2px; padding:8px 6px 6px 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); cursor:pointer; transition:border-color .16s, background-color .16s, box-shadow .16s; }
.dsh-tq-group[data-current-session="true"] { border-color:color-mix(in srgb, var(--tq-blue-bright) 62%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--tq-blue) 8%, var(--dsw-alias-bg-layer-1)); box-shadow:inset 3px 0 0 var(--tq-blue-bright); }
.dsh-tq-group[data-current-session="true"] .dsh-tq-group-title { color:var(--tq-blue-text); font-weight:650; }
.dsh-tq-group[data-current-session="true"] .dsh-tq-group-count { background:color-mix(in srgb, var(--tq-blue) 15%, transparent); color:var(--tq-blue-text); }
.dsh-tq-group-head { display:flex; align-items:center; gap:5px; min-width:0; padding:0 2px 4px; }
.dsh-tq-group-title { flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:4px; padding:0; border:0; border-radius:4px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:1.45; font-weight:600; text-align:left; cursor:pointer; }
.dsh-tq-group-title-text { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-group-title:hover .dsh-tq-group-title-text { text-decoration:underline; text-underline-offset:2px; }
.dsh-tq-group-open { flex:none; display:inline-flex; color:var(--dsw-alias-label-secondary); opacity:.35; transition:opacity .15s, transform .15s, color .15s; }
.dsh-tq-group-title:hover .dsh-tq-group-open, .dsh-tq-group-title:focus-visible .dsh-tq-group-open { opacity:1; color:var(--dsw-alias-brand-primary); transform:translate(1px, -1px); }
.dsh-tq-group-count { flex:none; min-width:20px; height:18px; padding:0 5px; display:inline-flex; align-items:center; justify-content:center; border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:10px; line-height:1; font-weight:600; font-variant-numeric:tabular-nums; }
.dsh-tq-running { flex:none; display:inline-flex; align-items:center; gap:4px; height:18px; padding:0 6px; border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); color:var(--dsw-alias-state-success-primary); font-size:10px; line-height:1; font-weight:650; white-space:nowrap; }
.dsh-tq-running-dot { width:5px; height:5px; border-radius:999px; background:currentColor; }
.dsh-tq-hide { position:relative; flex:none; width:22px; height:22px; padding:0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; justify-content:center; cursor:pointer; opacity:.55; transition:opacity .15s, background-color .15s, color .15s; }
.dsh-tq-hide::before { content:''; position:absolute; inset:-3px; border-radius:8px; }
.dsh-tq-group:hover .dsh-tq-hide, .dsh-tq-hide:focus-visible { opacity:1; }
.dsh-tq-hide:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-folded-note { padding:3px 4px 1px; font-size:10.5px; line-height:1.5; color:var(--dsw-alias-label-secondary); }
.dsh-tq-hidden { display:flex; flex-wrap:wrap; align-items:center; gap:4px; margin-top:2px; padding:10px 2px 2px; border-top:1px solid var(--dsw-alias-border-l1); font-size:10.5px; line-height:1.5; color:var(--dsw-alias-label-secondary); }
.dsh-tq-hidden .dsh-tq-link { max-width:100%; white-space:normal; overflow-wrap:anywhere; text-align:left; }
.dsh-tq-addtodo { align-self:stretch; display:inline-flex; align-items:center; justify-content:flex-start; gap:5px; height:28px; margin-top:2px; padding:0 7px; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11.5px; font-weight:500; cursor:pointer; transition:background-color .15s, color .15s; }
.dsh-tq-addtodo:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-inline { display:flex; flex-direction:column; gap:6px; margin-top:3px; padding:8px; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1)); border-radius:10px; background:var(--dsw-alias-bg-base); box-shadow:0 0 0 2px var(--tq-tint); }
.dsh-tq-inline:focus-within { border-color:var(--dsw-alias-brand-primary); }
.dsh-tq-inline-input { width:100%; min-height:42px; resize:none; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12.5px; line-height:1.55; padding:0; }
.dsh-tq-inline-input::placeholder { color:var(--dsw-alias-label-secondary); }
.dsh-tq-inline-foot { display:flex; align-items:center; flex-wrap:wrap; gap:3px; }
.dsh-tq-inline-hint { font-size:10.5px; line-height:1.5; color:var(--dsw-alias-label-secondary); }
.dsh-tq-inline-hint.is-error { padding:5px 7px; border-radius:7px; background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color:var(--dsw-alias-state-error-primary); overflow-wrap:anywhere; }
.dsh-tq-inline-close { flex:none; width:26px; height:26px; padding:0; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-inline-close:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-attach, .dsh-tq-pri-pick { flex:none; height:28px; min-width:28px; padding:0 7px; border:1px solid transparent; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; font-weight:500; line-height:1.4; display:inline-flex; align-items:center; justify-content:center; gap:4px; cursor:pointer; white-space:nowrap; transition:background-color .15s, color .15s, border-color .15s; }
.dsh-tq-attach:hover, .dsh-tq-pri-pick:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-pri-pick[data-priority="high"] { color:var(--dsw-alias-state-warn-primary); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); }
.dsh-tq-pri-pick[data-priority="low"] { color:var(--dsw-alias-state-idle-primary); }
.dsh-tq-thumbs { display:flex; flex-wrap:wrap; gap:5px; }
.dsh-tq-thumb { position:relative; width:48px; height:48px; border-radius:8px; overflow:hidden; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); cursor:default; }
.dsh-tq-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
.dsh-tq-thumb-remove { position:absolute; top:2px; right:2px; width:20px; height:20px; padding:0; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); display:flex; align-items:center; justify-content:center; cursor:pointer; transition:background-color .15s, color .15s, border-color .15s; }
.dsh-tq-thumb-remove::before { content:''; position:absolute; inset:-2px; border-radius:999px; }
.dsh-tq-thumb-remove:hover { border-color:var(--dsw-alias-state-error-primary); color:var(--dsw-alias-state-error-primary); }
.dsh-tq-warn { padding:7px 9px; border-radius:8px; background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color:var(--dsw-alias-state-error-primary); font-size:10.5px; line-height:1.5; }
.dsh-tq-row { display:flex; flex-direction:column; gap:2px; padding:7px 6px 6px; border:1px solid transparent; border-radius:10px; transition:background-color .15s, border-color .15s, opacity .15s; }
.dsh-tq-row:hover, .dsh-tq-row:focus-within { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-row[data-done="true"] { background:transparent; }
.dsh-tq-row[data-done="true"]:hover, .dsh-tq-row[data-done="true"]:focus-within { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-row[data-dragging="true"] { opacity:.5; }
.dsh-tq-row-main { display:grid; grid-template-columns:18px minmax(0, 1fr) auto; align-items:start; column-gap:8px; }
.dsh-tq-check { position:relative; flex:none; width:18px; height:18px; margin-top:1px; padding:0; border:1.5px solid var(--dsw-alias-border-l2); border-radius:6px; background:transparent; color:var(--dsw-alias-bg-base); display:flex; align-items:center; justify-content:center; cursor:pointer; transition:background-color .15s, border-color .15s, transform .15s; }
.dsh-tq-check::before { content:''; position:absolute; inset:-5px; border-radius:8px; }
.dsh-tq-check:hover { border-color:var(--dsw-alias-brand-primary); background:var(--tq-tint); }
.dsh-tq-check:active { transform:scale(.92); }
.dsh-tq-check[data-done="true"] { background:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); }
.dsh-tq-check[data-done="true"]:hover { background:var(--dsw-alias-brand-primary); }
.dsh-tq-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:4px; }
.dsh-tq-text { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12.5px; line-height:1.55; color:var(--dsw-alias-label-primary); cursor:default; }
.dsh-tq-text:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; border-radius:4px; }
.dsh-tq-text.is-clamped { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:4; overflow:hidden; cursor:pointer; }
.dsh-tq-textline { display:flex; align-items:flex-start; gap:3px; min-width:0; }
.dsh-tq-textline .dsh-tq-text { flex:1; min-width:0; }
.dsh-tq-textline .dsh-tq-edit { flex:1; min-width:0; }
.dsh-tq-row[data-done="true"] .dsh-tq-text { color:var(--dsw-alias-label-secondary); text-decoration:line-through; text-decoration-thickness:1px; }
.dsh-tq-meta { display:flex; align-items:center; flex-wrap:wrap; gap:3px 5px; min-height:20px; font-size:10.5px; line-height:1.45; color:var(--dsw-alias-label-secondary); }
.dsh-tq-meta-time { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.dsh-tq-meta-sep { flex:none; opacity:.55; }
.dsh-tq-grip { flex:none; width:15px; height:20px; margin-left:-3px; padding:0; display:inline-flex; align-items:center; justify-content:center; border-radius:4px; color:var(--dsw-alias-label-secondary); opacity:.5; cursor:grab; transition:opacity .15s, background-color .15s; }
.dsh-tq-row:hover .dsh-tq-grip, .dsh-tq-grip:focus-visible { opacity:.9; }
.dsh-tq-grip:hover { background:var(--dsw-alias-bg-layer-1); }
.dsh-tq-grip:active { cursor:grabbing; }
.dsh-tq-pri { flex:none; display:inline-flex; align-items:center; gap:3px; height:20px; margin-left:-3px; padding:0 5px 0 4px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:10.5px; line-height:1; font-weight:500; cursor:pointer; transition:background-color .15s, color .15s; }
.dsh-tq-pri:hover { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
.dsh-tq-pri[data-priority="high"] { color:var(--dsw-alias-state-warn-primary); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); }
.dsh-tq-pri[data-priority="low"] { color:var(--dsw-alias-state-idle-primary); }
.dsh-tq-more { position:relative; flex:none; width:24px; height:22px; margin-left:auto; padding:0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; opacity:.72; transition:opacity .15s, background-color .15s, color .15s; }
.dsh-tq-more::before { content:''; position:absolute; inset:-3px -2px; border-radius:8px; }
.dsh-tq-row:hover .dsh-tq-more, .dsh-tq-more:focus-visible, .dsh-tq-more[aria-expanded="true"] { opacity:1; }
.dsh-tq-more:hover, .dsh-tq-more[aria-expanded="true"] { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
.dsh-tq-sendbtn { flex:none; width:28px; height:28px; margin-top:-2px; padding:0; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); border-radius:8px; background:var(--tq-tint); color:var(--dsw-alias-brand-primary); display:flex; align-items:center; justify-content:center; cursor:pointer; transition:background-color .15s, border-color .15s, transform .15s, opacity .15s; }
.dsh-tq-sendbtn:hover:not(:disabled):not([aria-disabled="true"]) { background:var(--tq-tint-strong); border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 52%, transparent); }
.dsh-tq-sendbtn:active:not(:disabled):not([aria-disabled="true"]) { transform:translateY(1px); }
.dsh-tq-sendbtn:disabled, .dsh-tq-sendbtn[aria-disabled="true"] { color:var(--dsw-alias-label-secondary); border-color:transparent; background:transparent; opacity:.42; cursor:not-allowed; }
.dsh-tq-spinner { width:12px; height:12px; border:1.6px solid currentColor; border-right-color:transparent; border-radius:999px; animation:dsh-tq-spin .75s linear infinite; }
.dsh-tq-actions { display:flex; flex-wrap:wrap; align-items:center; gap:2px; margin:4px 0 0 0; padding:5px 0 0 2px; border-top:1px solid var(--dsw-alias-border-l1); animation:dsh-tq-reveal .16s ease-out; }
.dsh-tq-act { display:inline-flex; align-items:center; gap:4px; height:28px; padding:0 7px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:10.5px; font-weight:500; line-height:1.4; cursor:pointer; white-space:nowrap; transition:background-color .15s, color .15s; }
.dsh-tq-act:hover { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
.dsh-tq-act.is-danger:hover { background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color:var(--dsw-alias-state-error-primary); }
.dsh-tq-edit { width:100%; resize:none; border:1px solid var(--dsw-alias-brand-primary); border-radius:8px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:12.5px; line-height:1.55; padding:6px 8px; box-shadow:0 0 0 2px var(--tq-tint); }
.dsh-tq-editbar { display:flex; align-items:center; gap:4px; flex-wrap:wrap; margin-top:2px; }
.dsh-tq-pri-seg { display:inline-flex; align-items:center; flex:none; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-base); overflow:hidden; }
.dsh-tq-pri-opt { height:26px; border:0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:10.5px; line-height:1.4; padding:0 7px; cursor:pointer; }
.dsh-tq-pri-opt + .dsh-tq-pri-opt { border-left:1px solid var(--dsw-alias-border-l1); }
.dsh-tq-pri-opt[data-priority="high"] { color:var(--dsw-alias-state-warn-primary); }
.dsh-tq-pri-opt[data-priority="low"] { color:var(--dsw-alias-state-idle-primary); }
.dsh-tq-pri-opt[data-active="true"] { background:var(--dsw-alias-bg-layer-2); font-weight:600; }
.dsh-tq-pri-opt[data-active="true"][data-priority="normal"] { color:var(--dsw-alias-label-primary); }
.dsh-tq-pri-opt[data-active="true"][data-priority="high"] { background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); }
.dsh-tq-edit-hint { padding:0 2px; font-size:10px; line-height:1.5; color:var(--dsw-alias-label-secondary); }
.dsh-tq-edit-cancel, .dsh-tq-edit-save { flex:none; height:26px; padding:0 8px; border-radius:7px; font:inherit; font-size:10.5px; font-weight:600; line-height:1.4; cursor:pointer; white-space:nowrap; }
.dsh-tq-edit-cancel { border:1px solid var(--dsw-alias-border-l1); background:transparent; color:var(--dsw-alias-label-secondary); }
.dsh-tq-edit-cancel:hover { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
.dsh-tq-edit-save { border:0; background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); }
.dsh-tq-edit-save:hover { filter:brightness(1.07); }
.dsh-tq-edit-save:disabled { opacity:.42; cursor:not-allowed; }
.dsh-tq-move { display:flex; flex-direction:column; gap:4px; margin-top:3px; padding:5px; border:1px solid var(--dsw-alias-border-l2); border-radius:10px; background:var(--dsw-alias-bg-overlay); box-shadow:0 6px 18px color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent); }
.dsh-tq-move-search { display:flex; align-items:center; gap:6px; padding:4px 6px; border-bottom:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.dsh-tq-move-search:focus-within { color:var(--dsw-alias-brand-primary); box-shadow:inset 0 -1px 0 var(--dsw-alias-brand-primary); }
.dsh-tq-move-list { max-height:184px; overflow-y:auto; display:flex; flex-direction:column; gap:2px; overscroll-behavior:contain; }
.dsh-tq-move-row { display:flex; align-items:center; gap:6px; width:100%; min-height:28px; padding:4px 6px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:11.5px; line-height:1.45; text-align:left; cursor:pointer; }
.dsh-tq-move-row:hover, .dsh-tq-move-row[data-active="true"] { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-move-row:disabled { opacity:.45; cursor:default; }
.dsh-tq-group[data-drop="true"] { border-color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); box-shadow:0 0 0 2px var(--tq-tint); }
.dsh-tq-row[data-moved="true"] { animation:dsh-tq-moved 1.4s ease-out; }
.dsh-tq-note { display:flex; align-items:flex-start; gap:5px; font-size:10.5px; line-height:1.5; color:var(--dsw-alias-label-secondary); }
.dsh-tq-note > svg { flex:none; margin-top:1px; }
.dsh-tq-note.is-error { padding:5px 7px; border-radius:7px; background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color:var(--dsw-alias-state-error-primary); overflow-wrap:anywhere; }
.dsh-tq-empty { flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:20px 16px 28px; text-align:center; }
.dsh-tq-empty-art { width:56px; height:56px; margin-bottom:6px; display:flex; align-items:center; justify-content:center; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, var(--dsw-alias-border-l1)); border-radius:18px; background:linear-gradient(145deg, var(--tq-tint), var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-brand-primary); }
.dsh-tq-empty-title { font-size:13.5px; line-height:1.45; font-weight:600; color:var(--dsw-alias-label-primary); }
.dsh-tq-empty-body { max-width:232px; font-size:11.5px; line-height:1.7; color:var(--dsw-alias-label-secondary); }
.dsh-tq-empty-hint { display:inline-flex; align-items:center; gap:5px; margin-top:6px; padding:4px 9px; border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:10px; line-height:1.5; }
.dsh-tq-trigger { position:relative; display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; padding:0; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; transition:background-color .15s, color .15s; }
.dsh-tq-trigger:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-trigger:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.dsh-tq-badge { position:absolute; top:-3px; right:-4px; min-width:15px; height:15px; padding:0 4px; border-radius:999px; background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); font-size:9.5px; font-weight:700; line-height:15px; text-align:center; font-variant-numeric:tabular-nums; box-shadow:0 0 0 1.5px var(--dsw-alias-bg-base); }
.dsh-tq-list::-webkit-scrollbar, .dsh-tq-picker-list::-webkit-scrollbar, .dsh-tq-move-list::-webkit-scrollbar { width:8px; height:8px; }
.dsh-tq-list::-webkit-scrollbar-thumb, .dsh-tq-picker-list::-webkit-scrollbar-thumb, .dsh-tq-move-list::-webkit-scrollbar-thumb { border:2px solid transparent; border-radius:999px; background:var(--dsw-alias-border-l2); background-clip:content-box; }
.dsh-tq-list::-webkit-scrollbar-track, .dsh-tq-picker-list::-webkit-scrollbar-track, .dsh-tq-move-list::-webkit-scrollbar-track { background:transparent; }
@keyframes dsh-tq-moved { from { background:var(--tq-tint-strong); } to { background:transparent; } }
@keyframes dsh-tq-reveal { from { opacity:0; transform:translateY(-3px); } to { opacity:1; transform:translateY(0); } }
@keyframes dsh-tq-spin { to { transform:rotate(360deg); } }
@container (max-width:310px) {
  .dsh-tq-target-label { display:none; }
  .dsh-tq-workspace-path { display:none; }
  .dsh-tq-act { padding:0 5px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-tq *, .dsh-tq *::before, .dsh-tq *::after { animation-duration:.001ms !important; animation-iteration-count:1 !important; transition-duration:.001ms !important; }
}
`;

    function installStyle() {
      const element = document.createElement('style');
      element.setAttribute('data-dsh-todo-queue', '');
      element.textContent = CSS;
      document.head.appendChild(element);
      return () => element.remove();
    }

    /** Stable id for one queue item. */
    function newId() {
      const source = window.crypto;
      if (source !== undefined && typeof source.randomUUID === 'function') return source.randomUUID();
      return 'todo-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    /** Stable id for one prompt admission. */
    function newRequestId() {
      const source = window.crypto;
      if (source !== undefined && typeof source.randomUUID === 'function') return source.randomUUID();
      return 'request-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    /**
     * Compact local timestamp for the row meta line: 今天/昨天 for the last two
     * days, then month-day, then full date across years.
     */
    function formatShortTime(ms, labels) {
      if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '—';
      const date = new Date(ms);
      const now = new Date();
      const pad = (value) => String(value).padStart(2, '0');
      const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
      const today = labels !== undefined && typeof labels.today === 'string' ? labels.today : '';
      const yesterday = labels !== undefined && typeof labels.yesterday === 'string' ? labels.yesterday : '';
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      if (ms >= startOfToday) return `${today} ${clock}`.trim();
      if (ms >= startOfToday - 86400000) return `${yesterday} ${clock}`.trim();
      if (date.getFullYear() === now.getFullYear()) return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${clock}`;
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${clock}`;
    }

    /** Full local timestamp for the tooltip. */
    function formatFullTime(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '';
      const date = new Date(ms);
      const pad = (value) => String(value).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    }

    /** At most this many images ride with one task. */
    const MAX_IMAGES = 4;
    /** Above this many rows, older completed todos fold away. */
    const FOLD_LIMIT = 10;
    /** Longest edge kept when re-encoding a picked image. */
    const MAX_IMAGE_EDGE = 1200;
    /** JPEG quality for the re-encoded image. */
    const IMAGE_QUALITY = 0.78;
    /** Per-image base64 budget, and the whole-queue budget, in characters. */
    const MAX_IMAGE_CHARS = 700000;
    const MAX_TOTAL_CHARS = 1800000;
    const IMAGE_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

    /** Local urgency marker; this order is also the click-cycle order. */
    const PRIORITIES = ['normal', 'high', 'low'];

    function nextPriority(priority) {
      const index = PRIORITIES.indexOf(priority);
      return PRIORITIES[(index < 0 ? 0 : index + 1) % PRIORITIES.length];
    }

    function normalizePriority(value) {
      return PRIORITIES.includes(value) ? value : 'normal';
    }

    function priorityLabelKey(priority) {
      if (priority === 'high') return 'priority.high';
      if (priority === 'low') return 'priority.low';
      return 'priority.normal';
    }

    function newImageId() {
      const source = window.crypto;
      if (source !== undefined && typeof source.randomUUID === 'function') return source.randomUUID();
      return 'image-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    /** Browser-preview URL for one stored image part. */
    function imageDataUrl(image) {
      return 'data:' + image.mediaType + ';base64,' + image.data;
    }

    function totalImageChars(items) {
      let total = 0;
      for (const item of items) {
        if (!Array.isArray(item.images)) continue;
        for (const image of item.images) total += image.data.length;
      }
      return total;
    }

    /**
     * Re-encode one picked file to a bounded JPEG so a todo stays small enough
     * for localStorage, and so the prompt part fits the host image limits.
     * @param file - the picked or pasted File.
     * @returns `{ image }` or `{ reason }`.
     */
    function prepareImage(file) {
      return new Promise((resolve) => {
        const type = file !== undefined && file !== null && typeof file.type === 'string' ? file.type : '';
        if (!IMAGE_MEDIA_TYPES.includes(type) || typeof FileReader === 'undefined') {
          resolve({ reason: 'failed' });
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => resolve({ reason: 'failed' });
        reader.onload = () => {
          const source = typeof reader.result === 'string' ? reader.result : '';
          if (source === '') {
            resolve({ reason: 'failed' });
            return;
          }
          const image = new Image();
          image.onerror = () => resolve({ reason: 'failed' });
          image.onload = () => {
            const width = image.width || 0;
            const height = image.height || 0;
            if (width < 1 || height < 1) {
              resolve({ reason: 'failed' });
              return;
            }
            const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(width, height));
            const targetWidth = Math.max(1, Math.round(width * scale));
            const targetHeight = Math.max(1, Math.round(height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const context = canvas.getContext('2d');
            if (context === null) {
              resolve({ reason: 'failed' });
              return;
            }
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, targetWidth, targetHeight);
            context.drawImage(image, 0, 0, targetWidth, targetHeight);
            const encoded = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
            const comma = encoded.indexOf(',');
            const data = comma < 0 ? '' : encoded.slice(comma + 1);
            if (data === '') {
              resolve({ reason: 'failed' });
              return;
            }
            if (data.length > MAX_IMAGE_CHARS) {
              resolve({ reason: 'too-large' });
              return;
            }
            resolve({
              image: {
                id: newImageId(),
                mediaType: 'image/jpeg',
                data,
                ...(typeof file.name === 'string' && file.name !== '' ? { name: file.name } : {}),
              },
            });
          };
          image.src = source;
        };
        reader.readAsDataURL(file);
      });
    }

    /** Normalize one persisted row; anything malformed is dropped. */
    function normalizeItem(raw) {
      if (raw === null || typeof raw !== 'object') return null;
      if (typeof raw.id !== 'string' || typeof raw.sessionId !== 'string') return null;
      if (typeof raw.text !== 'string') return null;
      const text = raw.text.trim();
      if (text === '') return null;
      const item = {
        id: raw.id,
        sessionId: raw.sessionId,
        text,
        done: raw.done === true,
        createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : 0,
        priority: normalizePriority(raw.priority),
      };
      if (item.done && typeof raw.doneAt === 'number') item.doneAt = raw.doneAt;
      if (Array.isArray(raw.images)) {
        const images = [];
        for (const candidate of raw.images) {
          if (candidate === null || typeof candidate !== 'object') continue;
          if (typeof candidate.id !== 'string' || typeof candidate.data !== 'string') continue;
          if (candidate.data === '' || candidate.data.length > MAX_IMAGE_CHARS) continue;
          if (!IMAGE_MEDIA_TYPES.includes(candidate.mediaType)) continue;
          const image = { id: candidate.id, mediaType: candidate.mediaType, data: candidate.data };
          if (typeof candidate.name === 'string' && candidate.name !== '') image.name = candidate.name;
          images.push(image);
          if (images.length >= MAX_IMAGES) break;
        }
        if (images.length > 0) item.images = images;
      }
      return item;
    }

    function readStored() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null) return [];
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed && parsed.items) ? parsed.items : [];
        const seen = new Set();
        const items = [];
        for (const entry of list) {
          const item = normalizeItem(entry);
          if (item === null || seen.has(item.id)) continue;
          seen.add(item.id);
          items.push(item);
        }
        return items;
      } catch {
        return [];
      }
    }

    /** One browser-local queue with a uSES-compatible snapshot. */
    function createStore() {
      let items = readStored();
      let writeError = false;
      let hidden = readHidden();
      let snapshot = Object.freeze({ items, writeError, hidden: [...hidden] });
      const listeners = new Set();

      function readHidden() {
        try {
          const raw = window.localStorage.getItem(HIDDEN_KEY);
          if (raw === null) return new Set();
          const parsed = JSON.parse(raw);
          return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
        } catch {
          return new Set();
        }
      }

      function persistHidden() {
        try {
          window.localStorage.setItem(HIDDEN_KEY, JSON.stringify([...hidden]));
        } catch {
          /* Hiding is cosmetic; a full quota must not break the panel. */
        }
      }

      function publish(next, persist) {
        items = next;
        let failed = false;
        if (persist) {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, items }));
          } catch {
            /* The in-memory queue stays usable; the panel surfaces the write failure. */
            failed = true;
          }
        }
        writeError = failed;
        snapshot = Object.freeze({ items: items.slice(), writeError, hidden: [...hidden] });
        for (const listener of Array.from(listeners)) {
          try {
            listener();
          } catch {
            /* One broken consumer must not stop the others. */
          }
        }
      }

      function indexOf(id) {
        return items.findIndex((item) => item.id === id);
      }

      return {
        subscribe(listener) {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        getSnapshot() {
          return snapshot;
        },
        adopt() {
          hidden = readHidden();
          publish(readStored(), false);
        },
        hideSession(sessionId) {
          if (typeof sessionId !== 'string' || sessionId === '' || hidden.has(sessionId)) return;
          hidden.add(sessionId);
          persistHidden();
          publish(items.slice(), false);
        },
        showSession(sessionId) {
          if (!hidden.has(sessionId)) return;
          hidden.delete(sessionId);
          persistHidden();
          publish(items.slice(), false);
        },
        showAllHidden() {
          if (hidden.size === 0) return;
          hidden.clear();
          persistHidden();
          publish(items.slice(), false);
        },
        add(sessionId, text, images, priority) {
          const value = text.trim();
          if (value === '') return false;
          const list = Array.isArray(images) ? images.slice(0, MAX_IMAGES) : [];
          const next = items.concat([
            {
              id: newId(),
              sessionId,
              text: value,
              done: false,
              createdAt: Date.now(),
              priority: normalizePriority(priority),
              ...(list.length > 0 ? { images: list } : {}),
            },
          ]);
          if (totalImageChars(next) > MAX_TOTAL_CHARS) return false;
          publish(next, true);
          return true;
        },
        setPriority(id, priority) {
          const index = indexOf(id);
          const value = normalizePriority(priority);
          if (index < 0 || items[index].priority === value) return;
          const next = items.slice();
          next[index] = { ...next[index], priority: value };
          publish(next, true);
        },
        setDone(id, done) {
          const index = indexOf(id);
          if (index < 0 || items[index].done === done) return;
          const next = items.slice();
          const updated = { ...next[index], done };
          if (done) updated.doneAt = Date.now();
          else delete updated.doneAt;
          next[index] = updated;
          publish(next, true);
        },
        setText(id, text) {
          const value = text.trim();
          if (value === '') return;
          const index = indexOf(id);
          if (index < 0 || items[index].text === value) return;
          const next = items.slice();
          next[index] = { ...next[index], text: value };
          publish(next, true);
        },
        /** Roll text, priority, and images back to the snapshot taken when edit mode opened. */
        restoreItem(id, original) {
          const index = indexOf(id);
          if (index < 0 || original === null || original === undefined) return;
          const current = items[index];
          const text =
            typeof original.text === 'string' && original.text.trim() !== '' ? original.text.trim() : current.text;
          const priority = normalizePriority(original.priority);
          const currentImages = Array.isArray(current.images) ? current.images : [];
          const originalImages = Array.isArray(original.images)
            ? original.images.slice(0, MAX_IMAGES).map((image) => ({ ...image }))
            : [];
          const sameImages =
            originalImages.length === currentImages.length &&
            originalImages.every(
              (image, position) =>
                image.id === currentImages[position].id &&
                image.mediaType === currentImages[position].mediaType &&
                image.data === currentImages[position].data &&
                image.name === currentImages[position].name,
            );
          if (text === current.text && priority === current.priority && sameImages) return;
          const updated = { ...current, text, priority };
          if (originalImages.length > 0) updated.images = originalImages;
          else delete updated.images;
          const next = items.slice();
          next[index] = updated;
          if (totalImageChars(next) > MAX_TOTAL_CHARS) {
            if (currentImages.length > 0) updated.images = currentImages;
            else delete updated.images;
            next[index] = updated;
          }
          publish(next, true);
        },
        remove(id) {
          const index = indexOf(id);
          if (index < 0) return;
          const next = items.slice();
          next.splice(index, 1);
          publish(next, true);
        },
        removeImage(id, imageId) {
          const index = indexOf(id);
          if (index < 0) return;
          const current = items[index];
          if (!Array.isArray(current.images)) return;
          if (!current.images.some((image) => image.id === imageId)) return;
          const updated = { ...current, images: current.images.filter((image) => image.id !== imageId) };
          if (updated.images.length === 0) delete updated.images;
          const next = items.slice();
          next[index] = updated;
          publish(next, true);
        },
        addImage(id, image) {
          if (image === undefined || image === null || typeof image.data !== 'string' || image.data === '') {
            return 'missing';
          }
          const index = indexOf(id);
          if (index < 0) return 'missing';
          const current = items[index];
          const list = Array.isArray(current.images) ? current.images : [];
          if (list.length >= MAX_IMAGES) return 'limit';
          const updated = { ...current, images: list.concat([image]) };
          const probe = items.slice();
          probe[index] = updated;
          if (totalImageChars(probe) > MAX_TOTAL_CHARS) return 'full';
          const next = items.slice();
          next[index] = updated;
          publish(next, true);
          return 'ok';
        },
        moveWithinGroup(id, offset) {
          const index = indexOf(id);
          if (index < 0) return;
          const target = items[index];
          // 只在同一完成状态内换位：未完成区在上、已完成区在下。
          const siblings = items.filter(
            (item) => item.sessionId === target.sessionId && item.done === target.done,
          );
          const position = siblings.findIndex((item) => item.id === id);
          const neighbour = siblings[position + offset];
          if (neighbour === undefined) return;
          const next = items.slice();
          const from = indexOf(id);
          const to = indexOf(neighbour.id);
          next[from] = neighbour;
          next[to] = target;
          publish(next, true);
        },
        moveBefore(sourceId, targetId) {
          if (sourceId === targetId) return;
          const from = indexOf(sourceId);
          const to = indexOf(targetId);
          if (from < 0 || to < 0) return;
          if (items[from].sessionId !== items[to].sessionId) return;
          if (items[from].done !== items[to].done) return;
          const next = items.slice();
          const [moved] = next.splice(from, 1);
          const anchor = next.findIndex((item) => item.id === targetId);
          next.splice(anchor < 0 ? next.length : anchor, 0, moved);
          publish(next, true);
        },
        /**
         * Move one todo into another session. `beforeId` inserts before that item
         * when it belongs to the target session; otherwise the todo is appended at
         * the end of the target session's slice.
         */
        moveToSession(id, sessionId, beforeId) {
          if (typeof sessionId !== 'string' || sessionId === '') return false;
          const index = indexOf(id);
          if (index < 0) return false;
          const current = items[index];
          if (current.sessionId === sessionId && beforeId === undefined) return false;
          const next = items.slice();
          const [moved] = next.splice(index, 1);
          const updated = { ...moved, sessionId };
          if (typeof beforeId === 'string' && beforeId !== id) {
            const anchor = next.findIndex((item) => item.id === beforeId && item.sessionId === sessionId);
            if (anchor >= 0) {
              next.splice(anchor, 0, updated);
              publish(next, true);
              return true;
            }
          }
          let insertAt = next.length;
          for (let cursor = next.length - 1; cursor >= 0; cursor -= 1) {
            if (next[cursor].sessionId === sessionId) {
              insertAt = cursor + 1;
              break;
            }
          }
          next.splice(insertAt, 0, updated);
          publish(next, true);
          return true;
        },
        clearDone() {
          if (!items.some((item) => item.done)) return;
          publish(items.filter((item) => !item.done), true);
        },
      };
    }

    /** One stroked glyph; every icon in the panel comes from this helper. */
    function Glyph({ paths, size = 14, width = 1.8 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: width,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        paths.map((d, index) => h('path', { key: index, d })),
      );
    }

    const IconSend = () => h(Glyph, { paths: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'] });
    const IconCheck = () => h(Glyph, { paths: ['M4.5 12.5l5 5 10-11'], size: 11, width: 2.6 });
    const IconClose = () => h(Glyph, { paths: ['M6 6l12 12M18 6L6 18'], size: 12, width: 2 });
    const IconChevron = () => h(Glyph, { paths: ['M6 9l6 6 6-6'], size: 12, width: 2 });
    const IconPencil = () =>
      h(Glyph, {
        paths: ['M5 19l4-1 9.5-9.5a2.12 2.12 0 00-3-3L6 15z', 'M13.5 6.5l3 3'],
        size: 12,
      });
    const IconImage = () =>
      h(Glyph, {
        paths: ['M4 5.5h16v13H4z', 'M4 15l4.5-4.5 4 4L16 11l4 4', 'M9.6 9.6a1.3 1.3 0 11-2.6 0 1.3 1.3 0 012.6 0z'],
        size: 13,
      });
    const IconFlag = () => h(Glyph, { paths: ['M6 21V3.5', 'M6 4h11l-2 3.5 2 3.5H6z'], size: 12 });
    const IconMove = () => h(Glyph, { paths: ['M4 12h11', 'M11.5 8.5L15 12l-3.5 3.5', 'M19.5 5v14'], size: 12 });
    const IconEyeOff = () =>
      h(Glyph, {
        paths: [
          'M2.8 12S6.3 5.5 12 5.5 21.2 12 21.2 12 17.7 18.5 12 18.5 2.8 12 2.8 12z',
          'M9.9 9.9a3 3 0 004.2 4.2',
          'M4 4l16 16',
        ],
        size: 12,
      });

    /** Thumbnail strip shared by the row view, the bottom composer, and the inline editor. */
    function ImageStrip({ images, onRemove, t }) {
      if (!Array.isArray(images) || images.length === 0) return null;
      return h(
        'div',
        { className: 'dsh-tq-thumbs' },
        images.map((image) =>
          h(
            'div',
            { key: image.id, className: 'dsh-tq-thumb' },
            h('img', { src: imageDataUrl(image), alt: image.name !== undefined ? image.name : '' }),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-thumb-remove',
                title: t('image.remove'),
                'aria-label': t('image.remove'),
                onMouseDown: (event) => event.preventDefault(),
                onClick: () => onRemove(image.id),
              },
              h(IconClose),
            ),
          ),
        ),
      );
    }
    const IconFolder = () =>
      h(Glyph, {
        paths: ['M3.5 7a2 2 0 012-2h3.7l2 2.2h7.3a2 2 0 012 2v7.6a2 2 0 01-2 2h-13a2 2 0 01-2-2z'],
        size: 14,
      });
    const IconSearch = () =>
      h(Glyph, { paths: ['M11 4a7 7 0 100 14 7 7 0 000-14z', 'M20 20l-3.6-3.6'], size: 12, width: 1.9 });
    const IconUp = () => h(Glyph, { paths: ['M6 14l6-6 6 6'], size: 12, width: 2 });
    const IconDown = () => h(Glyph, { paths: ['M6 10l6 6 6-6'], size: 12, width: 2 });
    const IconPlus = () => h(Glyph, { paths: ['M12 5v14', 'M5 12h14'], size: 12, width: 2 });
    const IconMore = () => h(Glyph, { paths: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'], size: 13, width: 2.8 });
    const IconOpen = () => h(Glyph, { paths: ['M7 17L17 7', 'M9 7h8v8'], size: 11, width: 2 });
    const IconAlert = () =>
      h(Glyph, { paths: ['M12 8v5', 'M12 16.5h.01', 'M12 4.2L2.9 19h18.2z'], size: 12, width: 1.9 });
    const IconGrip = () =>
      h(Glyph, {
        paths: ['M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01'],
        size: 10,
        width: 2.6,
      });
    const QUEUE_PATHS = ['M4 6.5l1.5 1.5L8.4 5', 'M12 6.5h8', 'M4 12.5l1.5 1.5L8.4 11', 'M12 12.5h8', 'M12 18.5h8'];
    const IconQueue = ({ size = 15 } = {}) => h(Glyph, { paths: QUEUE_PATHS, size });

    function TodoTrigger({ store, openQueue, t }) {
      const state = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
      const open = state.items.filter((item) => !item.done).length;
      return h(
        'button',
        {
          type: 'button',
          className: 'dsh-tq-trigger',
          onClick: openQueue,
          title: open > 0 ? t('open') + ' · ' + t('count', { count: open }) : t('open'),
          'aria-label': t('open'),
        },
        h(IconQueue),
        open > 0 ? h('span', { className: 'dsh-tq-badge' }, open > 99 ? '99+' : String(open)) : null,
      );
    }

    /** The tab chip: the queue glyph plus the title captured when the tab opened. */
    function TodoTabTitle({ useTabInfo }) {
      const info = useTabInfo();
      const text = info !== undefined && info.tab !== undefined && typeof info.tab.title === 'string' ? info.tab.title : '';
      return h(
        'span',
        { className: 'dsh-tq-tabtitle' },
        h('span', { className: 'dsh-tq-tabtitle-icon' }, h(IconQueue, { size: 13 })),
        h('span', { className: 'dsh-tq-tabtitle-text' }, text),
      );
    }

    function TodoPanel({ sessionId, useSessions, useWorkspaces, store, sendPrompt, openSession, clientTimeZone, t }) {
      const state = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
      const byId = useSessions((snapshot) => snapshot.byId);
      const ids = useSessions((snapshot) => snapshot.ids);
      const workspaceSnapshot = useWorkspaces === undefined ? undefined : useWorkspaces((snapshot) => snapshot);
      const workspaces = workspaceSnapshot === undefined ? [] : workspaceSnapshot.items;
      const archivedSessionIds = workspaceSnapshot === undefined ? [] : workspaceSnapshot.archivedSessionIds;
      const [draft, setDraft] = React.useState('');
      const [target, setTarget] = React.useState(sessionId);
      const [sending, setSending] = React.useState({});
      const [errors, setErrors] = React.useState({});
      const [expanded, setExpanded] = React.useState({});
      const [dragging, setDragging] = React.useState(undefined);
      const [pickerOpen, setPickerOpen] = React.useState(false);
      const [query, setQuery] = React.useState('');
      const [activeIndex, setActiveIndex] = React.useState(0);
      const [inlineFor, setInlineFor] = React.useState(undefined);
      const [inlineDraft, setInlineDraft] = React.useState('');
      const [editingId, setEditingId] = React.useState(undefined);
      const [editDraft, setEditDraft] = React.useState('');
      const [expandedWorkspaces, setExpandedWorkspaces] = React.useState({});
      const [moveFor, setMoveFor] = React.useState(undefined);
      const [menuFor, setMenuFor] = React.useState(undefined);
      const [moveQuery, setMoveQuery] = React.useState('');
      const [moveIndex, setMoveIndex] = React.useState(0);
      const [justMoved, setJustMoved] = React.useState(undefined);
      const [dropTarget, setDropTarget] = React.useState(undefined);
      const [draftImages, setDraftImages] = React.useState([]);
      const [inlineImages, setInlineImages] = React.useState([]);
      const [imageError, setImageError] = React.useState(undefined);
      const [inlineImageError, setInlineImageError] = React.useState(undefined);
      const [editImageError, setEditImageError] = React.useState(undefined);
      const [draftPriority, setDraftPriority] = React.useState('normal');
      const [inlinePriority, setInlinePriority] = React.useState('normal');
      const [attachTarget, setAttachTarget] = React.useState('composer');
      const searchRef = React.useRef(null);
      const targetRef = React.useRef(null);
      const panelRef = React.useRef(null);
      const pickerListRef = React.useRef(null);
      const composerRef = React.useRef(null);
      const inlineRef = React.useRef(null);
      const editRef = React.useRef(null);
      const moveRef = React.useRef(null);
      const moveListRef = React.useRef(null);
      const moreButtonRefs = React.useRef(new Map());
      const actionTrayRefs = React.useRef(new Map());
      const inlineAddRefs = React.useRef(new Map());
      const editOriginalRef = React.useRef(null);
      const editTokenRef = React.useRef(0);
      const instanceIdRef = React.useRef(null);
      if (instanceIdRef.current === null) {
        instanceIdRef.current = 'dsh-tq-' + Math.random().toString(36).slice(2, 8);
      }
      const flashTimer = React.useRef(null);
      const fileRef = React.useRef(null);
      const dragId = React.useRef(undefined);
      const previousSession = React.useRef(sessionId);
      const instanceId = instanceIdRef.current;
      const targetListId = instanceId + '-target-list';
      const targetOptionId = (id) => instanceId + '-target-' + encodeURIComponent(id);
      const moveListId = instanceId + '-move-list';
      const moveOptionId = (id) => instanceId + '-move-' + encodeURIComponent(id);

      React.useEffect(() => {
        if (previousSession.current === sessionId) return;
        const previous = previousSession.current;
        previousSession.current = sessionId;
        setTarget((current) => (current === previous ? sessionId : current));
      }, [sessionId]);

      React.useEffect(() => {
        if (inlineFor === undefined) return;
        const node = inlineRef.current;
        if (node !== null) node.focus();
      }, [inlineFor]);

      React.useEffect(() => {
        if (moveFor === undefined) return;
        setMoveIndex(0);
        const node = moveRef.current;
        if (node !== null) node.focus();
      }, [moveFor, moveQuery]);

      React.useEffect(() => () => {
        if (flashTimer.current !== null) clearTimeout(flashTimer.current);
      }, []);

      React.useEffect(() => {
        if (editingId === undefined) return;
        const node = editRef.current;
        if (node !== null) {
          node.focus();
          node.setSelectionRange(node.value.length, node.value.length);
        }
      }, [editingId]);

      React.useEffect(() => {
        if (!pickerOpen) return;
        setActiveIndex(0);
        const node = searchRef.current;
        if (node !== null) node.focus();
      }, [pickerOpen, query]);

      React.useEffect(() => {
        if (!pickerOpen) return;
        const onPointerDown = (event) => {
          const node = composerRef.current;
          if (node !== null && event.target instanceof Node && node.contains(event.target)) return;
          setPickerOpen(false);
          setQuery('');
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        return () => document.removeEventListener('pointerdown', onPointerDown, true);
      }, [pickerOpen]);

      React.useEffect(() => {
        if (menuFor === undefined) return;
        const onPointerDown = (event) => {
          const target = event.target;
          if (target instanceof Element && target.closest('.dsh-tq-row[data-menu="true"]') !== null) return;
          setMenuFor(undefined);
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        return () => document.removeEventListener('pointerdown', onPointerDown, true);
      }, [menuFor]);

      function focusLater(resolveNode) {
        setTimeout(() => {
          const node = resolveNode();
          if (node !== null && node !== undefined && typeof node.focus === 'function') node.focus();
        }, 0);
      }

      const focusTarget = () => focusLater(() => targetRef.current);
      const focusMore = (id) => focusLater(() => moreButtonRefs.current.get(id) ?? null);
      const focusActionTray = (id) =>
        focusLater(() => {
          const tray = actionTrayRefs.current.get(id);
          return tray === undefined || tray === null ? null : tray.querySelector('button');
        });
      const focusInlineAdd = (sessionId) => focusLater(() => inlineAddRefs.current.get(sessionId) ?? null);
      const focusFirstRowControl = () =>
        focusLater(() => {
          const panel = panelRef.current;
          if (panel === null) return null;
          return panel.querySelector('.dsh-tq-more') ?? panel.querySelector('.dsh-tq-input');
        });

      React.useEffect(() => {
        setErrors((current) => {
          let next = null;
          for (const [id, entry] of Object.entries(current)) {
            const item = state.items.find((candidate) => candidate.id === id);
            const summary = item === undefined ? undefined : byId[item.sessionId];
            const stale =
              item === undefined ||
              item.done ||
              item.sessionId !== entry.sessionId ||
              (entry.busy === true && !(summary !== undefined && summary.running === true));
            if (!stale) continue;
            if (next === null) next = { ...current };
            delete next[id];
          }
          return next === null ? current : next;
        });
      }, [state.items, byId]);

      const groups = [];
      {
        const groupsById = new Map();
        for (const item of state.items) {
          let group = groupsById.get(item.sessionId);
          if (group === undefined) {
            group = { sessionId: item.sessionId, items: [] };
            groupsById.set(item.sessionId, group);
            groups.push(group);
          }
          group.items.push(item);
        }
        const latest = (group) => group.items.reduce((max, item) => Math.max(max, item.createdAt), 0);
        groups.sort((left, right) => {
          const leftCurrent = left.sessionId === sessionId ? 0 : 1;
          const rightCurrent = right.sessionId === sessionId ? 0 : 1;
          if (leftCurrent !== rightCurrent) return leftCurrent - rightCurrent;
          const leftOpen = left.items.some((item) => !item.done) ? 0 : 1;
          const rightOpen = right.items.some((item) => !item.done) ? 0 : 1;
          if (leftOpen !== rightOpen) return leftOpen - rightOpen;
          return latest(right) - latest(left);
        });
      }

      const openCount = state.items.filter((item) => !item.done).length;
      const doneCount = state.items.length - openCount;
      const summaryText =
        groups.length === 0
          ? t('summary.empty')
          : openCount === 0
            ? t('summary.allDone')
            : t('count', { count: openCount }) +
              (doneCount > 0 ? ' · ' + t('summary.done', { count: doneCount }) : '');

      const hiddenSet = new Set(state.hidden);
      const hiddenSessionEntries = [];
      {
        const seen = new Set();
        for (const group of groups) {
          if (!hiddenSet.has(group.sessionId) || seen.has(group.sessionId)) continue;
          seen.add(group.sessionId);
          const summary = byId[group.sessionId];
          hiddenSessionEntries.push({
            sessionId: group.sessionId,
            title: summary !== undefined && summary.displayTitle ? summary.displayTitle : group.sessionId,
          });
        }
      }

      /** Session id -> owning workspace, for the picker groups. */
      const workspaceBySession = new Map();
      const workspaceOrder = new Map();
      for (let index = 0; index < workspaces.length; index += 1) {
        const workspace = workspaces[index];
        workspaceOrder.set(String(workspace.workspaceId), index);
        for (const session of workspace.sessionIds) {
          const key = String(session);
          if (!workspaceBySession.has(key)) workspaceBySession.set(key, workspace);
        }
      }

      /** Two-level tree: workspace directory -> sessions -> todo rows. */
      const workspaceGroups = [];
      {
        const groupsByWorkspace = new Map();
        for (const group of groups) {
          const workspace = workspaceBySession.get(group.sessionId);
          const key = workspace !== undefined ? String(workspace.workspaceId) : '';
          let entry = groupsByWorkspace.get(key);
          if (entry === undefined) {
            entry = {
              key,
              title: workspace !== undefined ? workspace.title : t('workspace.other'),
              path: workspace !== undefined ? workspace.path : '',
              sessions: [],
            };
            groupsByWorkspace.set(key, entry);
            workspaceGroups.push(entry);
          }
          entry.sessions.push(group);
        }
        const currentWorkspace = workspaceBySession.get(sessionId);
        const currentKey = currentWorkspace !== undefined ? String(currentWorkspace.workspaceId) : '';
        const orderOf = (entry) =>
          workspaceOrder.has(entry.key) ? workspaceOrder.get(entry.key) : workspaces.length;
        workspaceGroups.sort((left, right) => {
          const leftCurrent = left.key === currentKey ? 0 : 1;
          const rightCurrent = right.key === currentKey ? 0 : 1;
          if (leftCurrent !== rightCurrent) return leftCurrent - rightCurrent;
          const leftOpen = left.sessions.some((group) => group.items.some((item) => !item.done)) ? 0 : 1;
          const rightOpen = right.sessions.some((group) => group.items.some((item) => !item.done)) ? 0 : 1;
          if (leftOpen !== rightOpen) return leftOpen - rightOpen;
          return orderOf(left) - orderOf(right);
        });
      }

      /** Every session the picker can offer: current, queued, and the recent list. */
      const universe = [];
      {
        const seen = new Set();
        const push = (id) => {
          if (typeof id !== 'string' || id === '' || seen.has(id)) return;
          seen.add(id);
          universe.push(id);
        };
        push(sessionId);
        push(target);
        for (const group of groups) push(group.sessionId);
        for (const id of ids) push(id);
      }

      const activityIndex = new Map();
      for (let index = 0; index < ids.length; index += 1) activityIndex.set(ids[index], index);

      /** Archived sessions never appear in the picker and cannot stay the composer target. */
      const archivedSessions = new Set();
      for (const id of archivedSessionIds) archivedSessions.add(String(id));

      /** Grouped + searchable session list, shared by the composer picker and the row move picker. */
      function buildPicker(needleRaw) {
        const needle = String(needleRaw ?? '').trim().toLowerCase();
        const groups = [];
        const buckets = new Map();
        for (const id of universe) {
          const summary = byId[id];
          const isCurrent = id === sessionId;
          if (archivedSessions.has(id)) continue;
          if (!isCurrent && summary !== undefined) {
            if (summary.blank === true) continue;
            if (summary.origin === 'subagent') continue;
          }
          const title = summary !== undefined && summary.displayTitle ? summary.displayTitle : id;
          const workspace = workspaceBySession.get(id);
          const workspaceTitle = workspace !== undefined ? workspace.title : t('picker.other');
          if (needle !== '') {
            const workspacePath = workspace !== undefined && typeof workspace.path === 'string' ? workspace.path : '';
            const sessionCwd = summary !== undefined && summary.cwd ? summary.cwd : '';
            const haystack = (
              title +
              '\n' +
              workspaceTitle +
              '\n' +
              sessionCwd +
              '\n' +
              workspacePath +
              '\n' +
              id
            ).toLowerCase();
            if (!haystack.includes(needle)) continue;
          }
          const key = workspace !== undefined ? String(workspace.workspaceId) : '';
          let bucket = buckets.get(key);
          if (bucket === undefined) {
            bucket = { key, title: workspaceTitle, items: [] };
            buckets.set(key, bucket);
            groups.push(bucket);
          }
          bucket.items.push({
            id,
            title,
            running: summary !== undefined && summary.running === true,
            isCurrent,
          });
        }
        groups.sort((left, right) => {
          const leftOrder = workspaceOrder.has(left.key) ? workspaceOrder.get(left.key) : workspaces.length;
          const rightOrder = workspaceOrder.has(right.key) ? workspaceOrder.get(right.key) : workspaces.length;
          if (leftOrder !== rightOrder) return leftOrder - rightOrder;
          return left.title.localeCompare(right.title);
        });
        const flat = [];
        for (const bucket of groups) {
          bucket.items.sort((left, right) => {
            if (left.isCurrent !== right.isCurrent) return left.isCurrent ? -1 : 1;
            const leftOrder = activityIndex.has(left.id) ? activityIndex.get(left.id) : Number.MAX_SAFE_INTEGER;
            const rightOrder = activityIndex.has(right.id) ? activityIndex.get(right.id) : Number.MAX_SAFE_INTEGER;
            return leftOrder - rightOrder;
          });
          for (const item of bucket.items) flat.push(item);
        }
        return { groups, flat };
      }

      const composerPicker = buildPicker(query);
      const pickerGroups = composerPicker.groups;
      const pickerFlat = composerPicker.flat;

      const selected =
        target !== undefined && !archivedSessions.has(target) && (byId[target] !== undefined || target === sessionId)
          ? target
          : sessionId;
      const selectedSummary = byId[selected];
      const selectedTitle = selectedSummary !== undefined && selectedSummary.displayTitle ? selectedSummary.displayTitle : selected;
      const selectedWorkspace = workspaceBySession.get(selected);
      const activeId = pickerFlat.length === 0 ? undefined : pickerFlat[Math.min(activeIndex, pickerFlat.length - 1)].id;
      const moveItem = moveFor === undefined ? undefined : state.items.find((entry) => entry.id === moveFor);
      const movePicker = buildPicker(moveQuery);
      const moveActiveId =
        movePicker.flat.length === 0 ? undefined : movePicker.flat[Math.min(moveIndex, movePicker.flat.length - 1)].id;

      React.useEffect(() => {
        if (!pickerOpen) return;
        const list = pickerListRef.current;
        if (list === null) return;
        const active = list.querySelector('[data-highlight="true"]');
        if (active !== null) active.scrollIntoView({ block: 'nearest' });
      }, [pickerOpen, activeId, query]);

      React.useEffect(() => {
        if (moveFor === undefined) return;
        const list = moveListRef.current;
        if (list === null) return;
        const active = list.querySelector('[data-active="true"]');
        if (active !== null) active.scrollIntoView({ block: 'nearest' });
      }, [moveFor, moveActiveId, moveQuery]);

      function choose(id) {
        setTarget(id);
        setPickerOpen(false);
        setQuery('');
        focusTarget();
      }

      function togglePicker() {
        setPickerOpen((open) => !open);
        setQuery('');
      }

      function onSearchKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setPickerOpen(false);
          setQuery('');
          focusTarget();
          return;
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setActiveIndex((index) => (pickerFlat.length === 0 ? 0 : Math.min(index + 1, pickerFlat.length - 1)));
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setActiveIndex((index) => Math.max(index - 1, 0));
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          const item = pickerFlat.length === 0 ? undefined : pickerFlat[Math.min(activeIndex, pickerFlat.length - 1)];
          if (item !== undefined) choose(item.id);
        }
      }

      function flashMoved(id) {
        setJustMoved(id);
        if (flashTimer.current !== null) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => {
          setJustMoved(undefined);
          flashTimer.current = null;
        }, 1400);
      }

      function openMove(item) {
        setMoveQuery('');
        setMoveIndex(0);
        setMenuFor(undefined);
        setMoveFor((current) => (current === item.id ? undefined : item.id));
      }

      function chooseMove(sessionId) {
        if (moveFor === undefined || moveItem === undefined) return;
        if (moveItem.sessionId === sessionId) return;
        const id = moveFor;
        if (store.moveToSession(id, sessionId)) flashMoved(id);
        setMoveFor(undefined);
        setMoveQuery('');
        focusMore(id);
      }

      function onMoveKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          const id = moveFor;
          setMoveFor(undefined);
          setMoveQuery('');
          if (id !== undefined) focusMore(id);
          return;
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setMoveIndex((index) => Math.min(index + 1, Math.max(0, movePicker.flat.length - 1)));
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setMoveIndex((index) => Math.max(index - 1, 0));
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          const entry = movePicker.flat[Math.min(moveIndex, Math.max(0, movePicker.flat.length - 1))];
          if (entry !== undefined) chooseMove(entry.id);
        }
      }

      function submit() {
        const text = draft.trim();
        if (text === '') return;
        if (!store.add(selected, text, draftImages, draftPriority)) {
          setImageError('full');
          return;
        }
        setDraft('');
        setDraftImages([]);
        setDraftPriority('normal');
        setImageError(undefined);
      }

      function resetInline() {
        setInlineDraft('');
        setInlineImages([]);
        setInlinePriority('normal');
        setInlineImageError(undefined);
      }

      function startInline(sessionId) {
        resetInline();
        setInlineFor(sessionId);
      }

      function closeInline(sessionId) {
        resetInline();
        setInlineFor(undefined);
        if (typeof sessionId === 'string') focusInlineAdd(sessionId);
      }

      function submitInline(sessionId) {
        const text = inlineDraft.trim();
        if (text === '') return;
        if (!store.add(sessionId, text, inlineImages, inlinePriority)) {
          setInlineImageError('full');
          return;
        }
        resetInline();
      }

      function imageMessage(reason) {
        if (reason === 'limit') return t('image.limit');
        if (reason === 'too-large') return t('image.tooLarge');
        if (reason === 'full') return t('image.full');
        return t('image.failed');
      }

      async function addImageFiles(files, kind) {
        const candidates = Array.from(files === undefined || files === null ? [] : files).filter(
          (file) =>
            file !== null &&
            file !== undefined &&
            typeof file.type === 'string' &&
            IMAGE_MEDIA_TYPES.includes(file.type),
        );
        if (candidates.length === 0) return;
        const setError = kind === 'inline' ? setInlineImageError : setImageError;
        const current = kind === 'inline' ? inlineImages : draftImages;
        const room = MAX_IMAGES - current.length;
        if (room <= 0) {
          setError('limit');
          return;
        }
        let error;
        const prepared = [];
        for (const file of candidates) {
          const result = await prepareImage(file);
          if (result.image !== undefined) prepared.push(result.image);
          else if (error === undefined) error = result.reason;
        }
        if (prepared.length > room) error = error ?? 'limit';
        if (prepared.length > 0) {
          const setter = kind === 'inline' ? setInlineImages : setDraftImages;
          setter(current.concat(prepared.slice(0, room)));
        }
        setError(error);
      }

      async function addImagesToEditing(files) {
        const targetId = editingId;
        if (targetId === undefined) return;
        const token = editTokenRef.current;
        const candidates = Array.from(files === undefined || files === null ? [] : files).filter(
          (file) =>
            file !== null &&
            file !== undefined &&
            typeof file.type === 'string' &&
            IMAGE_MEDIA_TYPES.includes(file.type),
        );
        if (candidates.length === 0) return;
        setEditImageError(undefined);
        let error;
        for (const file of candidates) {
          const result = await prepareImage(file);
          if (editTokenRef.current !== token) return;
          if (result.image === undefined) {
            if (error === undefined) error = result.reason;
            continue;
          }
          const outcome = store.addImage(targetId, result.image);
          if (outcome === 'ok') continue;
          if (error === undefined) error = outcome;
          break;
        }
        if (error !== undefined && editTokenRef.current === token) setEditImageError(error);
      }

      function openFilePicker(kind) {
        setAttachTarget(kind);
        if (kind === 'inline') setInlineImageError(undefined);
        else if (kind === 'edit') setEditImageError(undefined);
        else setImageError(undefined);
        const node = fileRef.current;
        if (node !== null) {
          node.value = '';
          node.click();
        }
      }

      function onFileInput(event) {
        const files = event.target.files;
        event.target.value = '';
        if (attachTarget === 'edit') {
          void addImagesToEditing(files);
          return;
        }
        void addImageFiles(files, attachTarget);
      }

      function onPasteImages(event, kind) {
        const data = event.clipboardData;
        if (data === null || data === undefined) return;
        const files = Array.from(data.files === undefined || data.files === null ? [] : data.files);
        if (!files.some((file) => typeof file.type === 'string' && IMAGE_MEDIA_TYPES.includes(file.type))) return;
        event.preventDefault();
        if (kind === 'edit') {
          void addImagesToEditing(files);
          return;
        }
        void addImageFiles(files, kind);
      }

      function startEdit(item) {
        editTokenRef.current += 1;
        editOriginalRef.current = {
          id: item.id,
          text: item.text,
          priority: item.priority,
          images: Array.isArray(item.images) ? item.images.map((image) => ({ ...image })) : [],
        };
        setEditDraft(item.text);
        setEditImageError(undefined);
        setMenuFor(undefined);
        setMoveFor(undefined);
        setEditingId(item.id);
      }

      function commitEdit(focusAfter) {
        const text = editDraft.trim();
        const id = editingId;
        editTokenRef.current += 1;
        editOriginalRef.current = null;
        if (text !== '' && id !== undefined) store.setText(id, text);
        setEditingId(undefined);
        if (focusAfter === true && id !== undefined) focusMore(id);
      }

      function cancelEdit(focusAfter) {
        const id = editingId;
        const original = editOriginalRef.current;
        if (original !== null && id === original.id) store.restoreItem(original.id, original);
        editTokenRef.current += 1;
        editOriginalRef.current = null;
        setEditingId(undefined);
        if (focusAfter === true && id !== undefined) focusMore(id);
      }

      async function send(item) {
        if (sending[item.id] === true) return;
        const summary = byId[item.sessionId];
        if (summary !== undefined && summary.running === true) {
          setErrors((current) => ({
            ...current,
            [item.id]: { message: t('send.busy'), busy: true, sessionId: item.sessionId },
          }));
          return;
        }
        setSending((current) => ({ ...current, [item.id]: true }));
        setErrors((current) => {
          if (current[item.id] === undefined) return current;
          const next = { ...current };
          delete next[item.id];
          return next;
        });
        try {
          const content = [{ type: 'text', text: item.text }];
          if (Array.isArray(item.images)) {
            for (const image of item.images) {
              content.push({
                type: 'image',
                mediaType: image.mediaType,
                data: image.data,
                ...(image.name !== undefined ? { name: image.name } : {}),
              });
            }
          }
          const result = await sendPrompt({
            requestId: newRequestId(),
            sessionId: item.sessionId,
            mode: 'queue',
            content,
            clientTimeZone,
          });
          if (result !== undefined && result !== null && result.ok === true) {
            store.setDone(item.id, true);
            openSession(item.sessionId);
          } else {
            const error = result === undefined || result === null ? undefined : result.error;
            const message =
              error !== undefined && error !== null && typeof error.message === 'string' && error.message !== ''
                ? error.message
                : t('send.failed');
            setErrors((current) => ({
              ...current,
              [item.id]: { message, busy: false, sessionId: item.sessionId },
            }));
          }
        } catch (error) {
          setErrors((current) => ({
            ...current,
            [item.id]: {
              message:
                error !== undefined && error !== null && error.message ? String(error.message) : t('send.failed'),
              busy: false,
              sessionId: item.sessionId,
            },
          }));
        } finally {
          setSending((current) => {
            const next = { ...current };
            delete next[item.id];
            return next;
          });
        }
      }

      function renderRow(item) {
        const isSending = sending[item.id] === true;
        const errorEntry = errors[item.id];
        const error =
          errorEntry !== undefined && errorEntry.sessionId === item.sessionId && !item.done
            ? errorEntry.message
            : undefined;
        const sessionBusy = byId[item.sessionId] !== undefined && byId[item.sessionId].running === true;
        const isLong = item.text.length > 260 || item.text.split('\n').length > 4;
        const isExpanded = expanded[item.id] === true;
        const isEditing = editingId === item.id;
        const menuOpen = menuFor === item.id && !isEditing;
        const actionsId = instanceId + '-actions-' + encodeURIComponent(item.id);
        const sendLabel = isSending ? t('row.sending') : sessionBusy ? t('send.busy') : t('row.send');
        const timeLabels = { today: t('time.today'), yesterday: t('time.yesterday') };

        const toggleMenu = () => {
          setMoveFor(undefined);
          if (menuOpen) {
            setMenuFor(undefined);
            focusMore(item.id);
          } else {
            setMenuFor(item.id);
            focusActionTray(item.id);
          }
        };
        const closeMenu = () => {
          setMenuFor(undefined);
          focusMore(item.id);
        };

        const textProps = {
          className: 'dsh-tq-text' + (isLong && !isExpanded ? ' is-clamped' : ''),
          title: isLong ? (isExpanded ? t('row.collapse') : t('row.expand')) : undefined,
          onClick: (event) => {
            event.stopPropagation();
            if (isLong) setExpanded((current) => ({ ...current, [item.id]: !isExpanded }));
          },
          onDoubleClick: () => startEdit(item),
        };
        if (isLong) {
          textProps.role = 'button';
          textProps.tabIndex = 0;
          textProps['aria-expanded'] = isExpanded;
          textProps.onKeyDown = (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            setExpanded((current) => ({ ...current, [item.id]: !isExpanded }));
          };
        }

        return h(
          'div',
          {
            key: item.id,
            className: 'dsh-tq-row',
            'data-done': item.done ? 'true' : 'false',
            'data-priority': item.priority,
            'data-menu': menuOpen ? 'true' : 'false',
            'data-dragging': dragging === item.id ? 'true' : 'false',
            'data-moved': justMoved === item.id ? 'true' : 'false',
            onDragOver: (event) => {
              if (dragId.current === undefined || dragId.current === item.id) return;
              event.preventDefault();
              event.stopPropagation();
              event.dataTransfer.dropEffect = 'move';
              const source = state.items.find((entry) => entry.id === dragId.current);
              if (source !== undefined && source.sessionId !== item.sessionId) setDropTarget(item.sessionId);
            },
            onDragLeave: () => {
              setDropTarget((current) => (current === item.sessionId ? undefined : current));
            },
            onDrop: (event) => {
              event.preventDefault();
              event.stopPropagation();
              const source = dragId.current;
              dragId.current = undefined;
              setDragging(undefined);
              setDropTarget(undefined);
              if (source === undefined || source === item.id) return;
              const moved = state.items.find((entry) => entry.id === source);
              if (moved === undefined) return;
              if (moved.sessionId === item.sessionId) {
                store.moveBefore(source, item.id);
                return;
              }
              if (store.moveToSession(source, item.sessionId, item.id)) flashMoved(source);
            },
          },
          h(
            'div',
            { className: 'dsh-tq-row-main' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-check',
                'data-done': item.done ? 'true' : 'false',
                'aria-label': t('row.toggle'),
                'aria-pressed': item.done,
                title: t('row.toggle'),
                onClick: () => store.setDone(item.id, !item.done),
              },
              item.done ? h(IconCheck) : null,
            ),
            h(
              'div',
              { className: 'dsh-tq-main' },
              h(
                'div',
                { className: 'dsh-tq-textline' },
                isEditing
                  ? h('textarea', {
                      ref: editRef,
                      className: 'dsh-tq-edit',
                      value: editDraft,
                      rows: Math.min(6, Math.max(2, Math.ceil(editDraft.length / 38))),
                      placeholder: t('inline.placeholder'),
                      'aria-label': t('row.edit'),
                      onChange: (event) => setEditDraft(event.target.value),
                      onKeyDown: (event) => {
                        if (event.key === 'Escape') {
                          event.preventDefault();
                          cancelEdit(true);
                          return;
                        }
                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                          event.preventDefault();
                          commitEdit(true);
                        }
                      },
                      onPaste: (event) => onPasteImages(event, 'edit'),
                      onBlur: (event) => {
                        const row = event.currentTarget.closest('.dsh-tq-row');
                        if (row !== null && event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) return;
                        commitEdit(false);
                      },
                    })
                  : h('div', textProps, item.text),
              ),
              moveFor === item.id && !isEditing
                ? h(
                    'div',
                    { className: 'dsh-tq-move' },
                    h(
                      'div',
                      { className: 'dsh-tq-move-search' },
                      h(IconSearch),
                      h('input', {
                        ref: moveRef,
                        className: 'dsh-tq-search',
                        value: moveQuery,
                        placeholder: t('move.placeholder'),
                        'aria-label': t('move.placeholder'),
                        role: 'combobox',
                        'aria-expanded': true,
                        'aria-autocomplete': 'list',
                        'aria-controls': moveListId,
                        'aria-activedescendant':
                          moveActiveId === undefined ? undefined : moveOptionId(moveActiveId),
                        onChange: (event) => setMoveQuery(event.target.value),
                        onKeyDown: onMoveKeyDown,
                      }),
                    ),
                    movePicker.flat.length === 0
                      ? h('div', { className: 'dsh-tq-picker-empty' }, t('move.empty'))
                      : h(
                          'div',
                          {
                            className: 'dsh-tq-move-list',
                            id: moveListId,
                            role: 'listbox',
                            'aria-label': t('move.placeholder'),
                            ref: moveListRef,
                          },
                          movePicker.groups.map((group) =>
                            h(
                              'div',
                              {
                                key: group.key === '' ? 'other' : group.key,
                                className: 'dsh-tq-picker-group',
                                role: 'group',
                                'aria-label': group.title,
                              },
                              h('div', { className: 'dsh-tq-picker-group-title' }, group.title),
                              group.items.map((entry) =>
                                h(
                                  'button',
                                  {
                                    key: entry.id,
                                    type: 'button',
                                    className: 'dsh-tq-move-row',
                                    id: moveOptionId(entry.id),
                                    role: 'option',
                                    tabIndex: -1,
                                    'aria-selected': entry.id === moveActiveId,
                                    'data-current': entry.id === item.sessionId ? 'true' : 'false',
                                    'data-active': entry.id === moveActiveId ? 'true' : 'false',
                                    disabled: entry.id === item.sessionId,
                                    title: entry.title,
                                    onClick: () => chooseMove(entry.id),
                                  },
                                  h('span', { className: 'dsh-tq-picker-row-title' }, entry.title),
                                  entry.id === item.sessionId
                                    ? h('span', { className: 'dsh-tq-current-tag' }, t('session.current'))
                                    : null,
                                  entry.running
                                    ? h('span', { className: 'dsh-tq-dot', title: t('session.busy'), 'aria-label': t('session.busy') })
                                    : null,
                                ),
                              ),
                            ),
                          ),
                        ),
                    h('div', { className: 'dsh-tq-picker-hint' }, t('picker.hint')),
                  )
                : null,
              isEditing
                ? h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'dsh-tq-editbar', onMouseDown: (event) => event.preventDefault() },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'dsh-tq-attach',
                          title: t('composer.attach'),
                          'aria-label': t('composer.attach'),
                          onClick: () => openFilePicker('edit'),
                        },
                        h(IconImage),
                        h('span', null, t('attach.label')),
                      ),
                      h(
                        'div',
                        { className: 'dsh-tq-pri-seg', role: 'group', 'aria-label': t('priority.set') },
                        ['high', 'normal', 'low'].map((level) =>
                          h(
                            'button',
                            {
                              key: level,
                              type: 'button',
                              className: 'dsh-tq-pri-opt',
                              'data-priority': level,
                              'data-active': item.priority === level ? 'true' : 'false',
                              'aria-pressed': item.priority === level,
                              title: t(priorityLabelKey(level)),
                              onClick: () => store.setPriority(item.id, level),
                            },
                            t(priorityLabelKey(level)),
                          ),
                        ),
                      ),
                      h('span', { className: 'dsh-tq-spacer' }),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'dsh-tq-edit-cancel',
                          onClick: () => cancelEdit(true),
                        },
                        t('edit.cancel'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'dsh-tq-edit-save',
                          disabled: editDraft.trim() === '',
                          onClick: () => commitEdit(true),
                        },
                        t('edit.save'),
                      ),
                    ),
                    h('div', { className: 'dsh-tq-edit-hint' }, t('edit.hint')),
                  )
                : null,
              isEditing && editImageError !== undefined
                ? h('div', { className: 'dsh-tq-inline-hint is-error' }, imageMessage(editImageError))
                : null,
              item.images !== undefined && item.images.length > 0
                ? h(ImageStrip, {
                    images: item.images,
                    onRemove: (imageId) => store.removeImage(item.id, imageId),
                    t,
                  })
                : null,
              h(
                'div',
                { className: 'dsh-tq-meta' },
                h(
                  'span',
                  {
                    className: 'dsh-tq-grip',
                    draggable: true,
                    title: t('row.drag'),
                    'aria-label': t('row.drag'),
                    onDragStart: (event) => {
                      dragId.current = item.id;
                      setDragging(item.id);
                      event.dataTransfer.effectAllowed = 'move';
                      try {
                        event.dataTransfer.setData('text/plain', item.id);
                      } catch {
                        /* Some browsers refuse custom drag data; the ref is what we read. */
                      }
                    },
                    onDragEnd: () => {
                      dragId.current = undefined;
                      setDragging(undefined);
                      setDropTarget(undefined);
                    },
                  },
                  h(IconGrip),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-pri',
                    'data-priority': item.priority,
                    title: t('priority.cycle', { level: t(priorityLabelKey(item.priority)) }),
                    'aria-label': t('priority.cycle', { level: t(priorityLabelKey(item.priority)) }),
                    onClick: () => store.setPriority(item.id, nextPriority(item.priority)),
                  },
                  h(IconFlag),
                  h('span', null, t(priorityLabelKey(item.priority))),
                ),
                h(
                  'span',
                  { className: 'dsh-tq-meta-time', title: formatFullTime(item.createdAt) },
                  t('meta.created', { time: formatShortTime(item.createdAt, timeLabels) }),
                ),
                item.done && typeof item.doneAt === 'number' ? h('span', { className: 'dsh-tq-meta-sep' }, '·') : null,
                item.done && typeof item.doneAt === 'number'
                  ? h(
                      'span',
                      { className: 'dsh-tq-meta-time', title: formatFullTime(item.doneAt) },
                      t('meta.done', { time: formatShortTime(item.doneAt, timeLabels) }),
                    )
                  : null,
                isEditing
                  ? null
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsh-tq-more',
                        ref: (node) => {
                          if (node === null) moreButtonRefs.current.delete(item.id);
                          else moreButtonRefs.current.set(item.id, node);
                        },
                        'aria-label': t('row.more'),
                        'aria-expanded': menuOpen,
                        'aria-controls': menuOpen ? actionsId : undefined,
                        title: t('row.more'),
                        onClick: toggleMenu,
                        onKeyDown: (event) => {
                          if (event.key !== 'Escape' || !menuOpen) return;
                          event.preventDefault();
                          event.stopPropagation();
                          closeMenu();
                        },
                      },
                      h(IconMore),
                    ),
              ),
              isSending
                ? h('div', { className: 'dsh-tq-note', role: 'status' }, h('span', { className: 'dsh-tq-spinner' }), t('row.sending'))
                : null,
              error !== undefined
                ? h('div', { className: 'dsh-tq-note is-error', role: 'alert' }, h(IconAlert), h('span', null, error))
                : null,
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-sendbtn',
                title: sendLabel,
                'aria-label': sendLabel,
                'aria-busy': isSending,
                'aria-disabled': sessionBusy || isSending ? true : undefined,
                disabled: item.done || isSending,
                onClick: () => {
                  void send(item);
                },
              },
              isSending ? h('span', { className: 'dsh-tq-spinner' }) : h(IconSend),
            ),
          ),
          menuOpen
            ? h(
                'div',
                {
                  className: 'dsh-tq-actions',
                  id: actionsId,
                  role: 'group',
                  'aria-label': t('row.more'),
                  ref: (node) => {
                    if (node === null) actionTrayRefs.current.delete(item.id);
                    else actionTrayRefs.current.set(item.id, node);
                  },
                  onKeyDown: (event) => {
                    if (event.key !== 'Escape') return;
                    event.preventDefault();
                    event.stopPropagation();
                    closeMenu();
                  },
                },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-act',
                    title: t('row.edit'),
                    onClick: () => startEdit(item),
                  },
                  h(IconPencil),
                  t('action.edit'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-act',
                    title: t('row.move'),
                    onClick: () => openMove(item),
                  },
                  h(IconMove),
                  t('action.move'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-act',
                    title: t('row.up'),
                    'aria-label': t('row.up'),
                    onClick: () => store.moveWithinGroup(item.id, -1),
                  },
                  h(IconUp),
                  t('row.up'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-act',
                    title: t('row.down'),
                    'aria-label': t('row.down'),
                    onClick: () => store.moveWithinGroup(item.id, 1),
                  },
                  h(IconDown),
                  t('row.down'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-act is-danger',
                    title: t('row.remove'),
                    onClick: () => {
                      setMenuFor(undefined);
                      store.remove(item.id);
                      focusFirstRowControl();
                    },
                  },
                  h(IconClose),
                  t('action.delete'),
                ),
              )
            : null,
        );
      }

      return h(
        'div',
        { className: 'dsh-tq', ref: panelRef },
        h(
          'div',
          { className: 'dsh-tq-head' },
          h('span', { className: 'dsh-tq-brand' }, h(IconQueue, { size: 17 })),
          h(
            'div',
            { className: 'dsh-tq-heading' },
            h('div', { className: 'dsh-tq-title' }, t('title')),
            h('div', { className: 'dsh-tq-count' }, summaryText),
          ),
          h(
            'div',
            { className: 'dsh-tq-head-actions' },
            doneCount > 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-tq-link',
                    onClick: () => {
                      store.clearDone();
                      focusFirstRowControl();
                    },
                  },
                  t('clearDone'),
                )
              : null,
          ),
        ),
        state.writeError === true ? h('div', { className: 'dsh-tq-warn' }, t('storage.full')) : null,
        groups.length === 0
          ? h(
              'div',
              { className: 'dsh-tq-empty' },
              h('div', { className: 'dsh-tq-empty-art' }, h(IconQueue, { size: 26 })),
              h('div', { className: 'dsh-tq-empty-title' }, t('empty.title')),
              h('div', { className: 'dsh-tq-empty-body' }, t('empty.body')),
              h('div', { className: 'dsh-tq-empty-hint' }, t('empty.hint')),
            )
          : h(
              'div',
              { className: 'dsh-tq-list' },
              workspaceGroups.map((workspaceGroup) => {
                const allItems = [];
                for (const group of workspaceGroup.sessions) {
                  for (const item of group.items) allItems.push(item);
                }
                const expanded = expandedWorkspaces[workspaceGroup.key] === true;
                let visibleIds = null;
                let foldedCount = 0;
                if (!expanded && allItems.length > FOLD_LIMIT) {
                  const unfinished = allItems.filter((item) => !item.done);
                  const completed = allItems
                    .filter((item) => item.done)
                    .sort((left, right) => (right.doneAt ?? right.createdAt) - (left.doneAt ?? left.createdAt));
                  const room = Math.max(0, FOLD_LIMIT - unfinished.length);
                  const shownCompleted = completed.slice(0, room);
                  foldedCount = completed.length - shownCompleted.length;
                  if (foldedCount > 0) {
                    visibleIds = new Set();
                    for (const item of unfinished) visibleIds.add(item.id);
                    for (const item of shownCompleted) visibleIds.add(item.id);
                  }
                }
                const sessions = workspaceGroup.sessions
                  .map((group) => ({
                    group,
                    items: visibleIds === null ? group.items : group.items.filter((item) => visibleIds.has(item.id)),
                  }))
                  .filter((entry) => !hiddenSet.has(entry.group.sessionId));
                if (sessions.length === 0) return null;
                const workspaceOpen = sessions.reduce(
                  (total, entry) => total + entry.items.filter((item) => !item.done).length,
                  0,
                );
                return h(
                  'div',
                  {
                    key: workspaceGroup.key === '' ? 'other' : workspaceGroup.key,
                    className: 'dsh-tq-workspace',
                  },
                  h(
                    'div',
                    { className: 'dsh-tq-workspace-head' },
                    h('span', { className: 'dsh-tq-workspace-icon' }, h(IconFolder)),
                    h(
                      'div',
                      { className: 'dsh-tq-workspace-info' },
                      h(
                        'span',
                        {
                          className: 'dsh-tq-workspace-title',
                          title: workspaceGroup.path !== '' ? workspaceGroup.path : workspaceGroup.title,
                        },
                        workspaceGroup.title,
                      ),
                      workspaceGroup.path !== ''
                        ? h(
                            'span',
                            { className: 'dsh-tq-workspace-path', title: workspaceGroup.path },
                            workspaceGroup.path,
                          )
                        : null,
                    ),
                    h(
                      'div',
                      { className: 'dsh-tq-workspace-side' },
                      h(
                        'span',
                        {
                          className: 'dsh-tq-workspace-count',
                          title: t('count', { count: workspaceOpen }),
                        },
                        String(workspaceOpen),
                      ),
                      foldedCount > 0
                        ? h(
                            'button',
                            {
                              type: 'button',
                              className: 'dsh-tq-link',
                              onClick: () =>
                                setExpandedWorkspaces((current) => ({ ...current, [workspaceGroup.key]: true })),
                            },
                            t('fold.show', { count: foldedCount }),
                          )
                        : expanded && allItems.length > FOLD_LIMIT && allItems.some((item) => item.done)
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-tq-link',
                                onClick: () =>
                                  setExpandedWorkspaces((current) => ({ ...current, [workspaceGroup.key]: false })),
                              },
                              t('fold.hide'),
                            )
                          : null,
                    ),
                  ),
                  h(
                    'div',
                    { className: 'dsh-tq-sessions' },
                    sessions.map(({ group, items }) => {
                      const summary = byId[group.sessionId];
                      const sessionTitle =
                        summary !== undefined && summary.displayTitle ? summary.displayTitle : group.sessionId;
                      const groupOpen = items.filter((item) => !item.done).length;
                      const foldedItems = group.items.length - items.length;
                      const ordered = items
                        .slice()
                        .sort((left, right) => (left.done === right.done ? 0 : left.done ? 1 : -1));
                      return h(
                        'div',
                        {
                          key: group.sessionId,
                          className: 'dsh-tq-group',
                          'data-current-session': group.sessionId === sessionId ? 'true' : 'false',
                          'data-drop': dropTarget === group.sessionId ? 'true' : 'false',
                          onClick: (event) => {
                            if (editingId !== undefined) return;
                            const target = event.target;
                            if (target === null || target === undefined || typeof target.closest !== 'function') return;
                            if (
                              target.closest(
                                'button, input, textarea, select, a, .dsh-tq-thumb, .dsh-tq-inline, .dsh-tq-inline-hint, .dsh-tq-move, .dsh-tq-editbar, .dsh-tq-edit-hint, .dsh-tq-note, [role="button"], [draggable="true"], [contenteditable="true"]',
                              ) !== null
                            ) {
                              return;
                            }
                            openSession(group.sessionId);
                          },
                        },
                        h(
                          'div',
                          {
                            className: 'dsh-tq-group-head',
                            onDragOver: (event) => {
                              if (dragId.current === undefined) return;
                              const source = state.items.find((entry) => entry.id === dragId.current);
                              if (source === undefined || source.sessionId === group.sessionId) return;
                              event.preventDefault();
                              event.stopPropagation();
                              event.dataTransfer.dropEffect = 'move';
                              setDropTarget(group.sessionId);
                            },
                            onDragLeave: () =>
                              setDropTarget((current) => (current === group.sessionId ? undefined : current)),
                            onDrop: (event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              const source = dragId.current;
                              dragId.current = undefined;
                              setDragging(undefined);
                              setDropTarget(undefined);
                              if (source === undefined) return;
                              const moved = state.items.find((entry) => entry.id === source);
                              if (moved === undefined || moved.sessionId === group.sessionId) return;
                              if (store.moveToSession(source, group.sessionId)) flashMoved(source);
                            },
                          },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'dsh-tq-group-title',
                              title: t('session.open') + ' · ' + sessionTitle,
                              'aria-label': t('session.open') + ': ' + sessionTitle,
                              onClick: (event) => {
                                event.stopPropagation();
                                openSession(group.sessionId);
                              },
                            },
                            h('span', { className: 'dsh-tq-group-title-text' }, sessionTitle),
                            h('span', { className: 'dsh-tq-group-open', 'aria-hidden': true }, h(IconOpen)),
                          ),
                          group.sessionId === sessionId
                            ? h('span', { className: 'dsh-tq-current-tag' }, t('session.currentBadge'))
                            : null,
                          h('span', { className: 'dsh-tq-group-count' }, String(groupOpen)),
                          summary !== undefined && summary.running
                            ? h(
                                'span',
                                { className: 'dsh-tq-running' },
                                h('span', { className: 'dsh-tq-running-dot' }),
                                t('session.busy'),
                              )
                            : null,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'dsh-tq-hide',
                              title: t('session.hide'),
                              'aria-label': t('session.hide'),
                              onClick: () => {
                                store.hideSession(group.sessionId);
                                focusFirstRowControl();
                              },
                            },
                            h(IconEyeOff),
                          ),
                        ),
                        foldedItems > 0
                          ? h('div', { className: 'dsh-tq-folded-note' }, t('fold.session', { count: foldedItems }))
                          : null,
                        ordered.map(renderRow),
                        inlineFor === group.sessionId
                          ? h(
                              'div',
                              { className: 'dsh-tq-inline' },
                              h('textarea', {
                                ref: inlineRef,
                                className: 'dsh-tq-inline-input',
                                value: inlineDraft,
                                rows: 2,
                                placeholder: t('inline.placeholder'),
                                'aria-label': t('inline.placeholder'),
                                onChange: (event) => setInlineDraft(event.target.value),
                                onPaste: (event) => onPasteImages(event, 'inline'),
                                onKeyDown: (event) => {
                                  if (event.key === 'Escape') {
                                    event.preventDefault();
                                    closeInline(group.sessionId);
                                    return;
                                  }
                                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) {
                                    return;
                                  }
                                  event.preventDefault();
                                  submitInline(group.sessionId);
                                },
                              }),
                              h(ImageStrip, {
                                images: inlineImages,
                                onRemove: (imageId) =>
                                  setInlineImages((current) => current.filter((image) => image.id !== imageId)),
                                t,
                              }),
                              inlineImageError !== undefined
                                ? h('div', { className: 'dsh-tq-inline-hint is-error' }, imageMessage(inlineImageError))
                                : null,
                              h(
                                'div',
                                { className: 'dsh-tq-inline-foot' },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-tq-pri-pick',
                                    'data-priority': inlinePriority,
                                    title: t('priority.cycle', {
                                      level: t(priorityLabelKey(inlinePriority)),
                                    }),
                                    'aria-label': t('priority.set'),
                                    onClick: () => setInlinePriority((current) => nextPriority(current)),
                                  },
                                  h(IconFlag),
                                  h('span', null, t(priorityLabelKey(inlinePriority))),
                                ),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-tq-attach',
                                    title: t('composer.attach'),
                                    'aria-label': t('composer.attach'),
                                    onClick: () => openFilePicker('inline'),
                                  },
                                  h(IconImage),
                                  h('span', null, t('attach.label')),
                                ),
                                h('span', { className: 'dsh-tq-spacer' }),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-tq-inline-close',
                                    title: t('inline.cancel'),
                                    'aria-label': t('inline.cancel'),
                                    onClick: () => closeInline(group.sessionId),
                                  },
                                  h(IconClose),
                                ),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-tq-add is-sm',
                                    disabled: inlineDraft.trim() === '',
                                    onClick: () => submitInline(group.sessionId),
                                  },
                                  t('inline.submit'),
                                ),
                              ),
                              h('div', { className: 'dsh-tq-inline-hint' }, t('inline.hint')),
                            )
                          : h(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-tq-addtodo',
                                ref: (node) => {
                                  if (node === null) inlineAddRefs.current.delete(group.sessionId);
                                  else inlineAddRefs.current.set(group.sessionId, node);
                                },
                                title: t('inline.add') + ' · ' + sessionTitle,
                                onClick: () => startInline(group.sessionId),
                              },
                              h(IconPlus),
                              h('span', null, t('inline.add')),
                            ),
                      );
                    }),
                  ),
                );
              }),
              hiddenSessionEntries.length > 0
                ? h(
                    'div',
                    { className: 'dsh-tq-hidden' },
                    h('span', null, t('hidden.summary', { count: hiddenSessionEntries.length })),
                    hiddenSessionEntries.map((entry) =>
                      h(
                        'button',
                        {
                          key: entry.sessionId,
                          type: 'button',
                          className: 'dsh-tq-link',
                          title: entry.sessionId,
                          onClick: () => {
                            store.showSession(entry.sessionId);
                            focusInlineAdd(entry.sessionId);
                          },
                        },
                        entry.title,
                      ),
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'dsh-tq-link', onClick: () => store.showAllHidden() },
                      t('hidden.showAll'),
                    ),
                  )
                : null,
            ),
        h(
          'div',
          { className: 'dsh-tq-composer', ref: composerRef },
          pickerOpen
            ? h(
                'div',
                { className: 'dsh-tq-picker' },
                h(
                  'div',
                  { className: 'dsh-tq-search-row' },
                  h(IconSearch),
                  h('input', {
                    ref: searchRef,
                    className: 'dsh-tq-search',
                    value: query,
                    placeholder: t('picker.placeholder'),
                    'aria-label': t('picker.placeholder'),
                    role: 'combobox',
                    'aria-expanded': true,
                    'aria-autocomplete': 'list',
                    'aria-controls': targetListId,
                    'aria-activedescendant': activeId === undefined ? undefined : targetOptionId(activeId),
                    onChange: (event) => setQuery(event.target.value),
                    onKeyDown: onSearchKeyDown,
                  }),
                ),
                pickerFlat.length === 0
                  ? h('div', { className: 'dsh-tq-picker-empty' }, t('picker.empty'))
                  : h(
                      'div',
                      {
                        className: 'dsh-tq-picker-list',
                        id: targetListId,
                        role: 'listbox',
                        'aria-label': t('picker.placeholder'),
                        ref: pickerListRef,
                      },
                      pickerGroups.map((group) =>
                        h(
                          'div',
                          {
                            key: group.key === '' ? 'other' : group.key,
                            className: 'dsh-tq-picker-group',
                            role: 'group',
                            'aria-label': group.title,
                          },
                          h('div', { className: 'dsh-tq-picker-group-title' }, group.title),
                          group.items.map((item) =>
                            h(
                              'button',
                              {
                                key: item.id,
                                type: 'button',
                                className: 'dsh-tq-picker-row',
                                id: targetOptionId(item.id),
                                role: 'option',
                                tabIndex: -1,
                                'aria-selected': item.id === selected,
                                'data-selected': item.id === selected ? 'true' : 'false',
                                'data-highlight': item.id === activeId ? 'true' : 'false',
                                title: group.title + ' / ' + item.title,
                                onClick: () => choose(item.id),
                              },
                              h('span', { className: 'dsh-tq-picker-row-title' }, item.title),
                              item.id === sessionId
                                ? h('span', { className: 'dsh-tq-current-tag' }, t('session.current'))
                                : null,
                              item.running
                                ? h('span', { className: 'dsh-tq-dot', title: t('session.busy'), 'aria-label': t('session.busy') })
                                : null,
                              item.id === selected ? h(IconCheck) : null,
                            ),
                          ),
                        ),
                      ),
                    ),
                h('div', { className: 'dsh-tq-picker-hint' }, t('picker.hint')),
              )
            : null,
          h('textarea', {
            className: 'dsh-tq-input',
            value: draft,
            rows: 3,
            placeholder: t('composer.placeholder'),
            'aria-label': t('composer.placeholder'),
            onChange: (event) => setDraft(event.target.value),
            onPaste: (event) => onPasteImages(event, 'composer'),
            onKeyDown: (event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              submit();
            },
          }),
          h(ImageStrip, {
            images: draftImages,
            onRemove: (imageId) => setDraftImages((current) => current.filter((image) => image.id !== imageId)),
            t,
          }),
          imageError !== undefined
            ? h('div', { className: 'dsh-tq-inline-hint is-error' }, imageMessage(imageError))
            : null,
          h(
            'div',
            { className: 'dsh-tq-target-row' },
            h('span', { className: 'dsh-tq-target-label' }, t('composer.target')),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-target',
                ref: targetRef,
                title:
                  t('composer.target') +
                  ' · ' +
                  (selectedWorkspace !== undefined ? selectedWorkspace.title + ' / ' : '') +
                  selectedTitle,
                'aria-label': t('composer.target') + ': ' + selectedTitle,
                'aria-expanded': pickerOpen,
                onClick: togglePicker,
              },
              selectedWorkspace !== undefined
                ? h('span', { className: 'dsh-tq-target-ws' }, selectedWorkspace.title)
                : null,
              selectedWorkspace !== undefined ? h('span', { className: 'dsh-tq-target-sep' }, '·') : null,
              h('span', { className: 'dsh-tq-target-title' }, selectedTitle),
              h('span', { className: 'dsh-tq-chevron' }, h(IconChevron)),
            ),
          ),
          h(
            'div',
            { className: 'dsh-tq-foot' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-pri-pick',
                'data-priority': draftPriority,
                title: t('priority.cycle', { level: t(priorityLabelKey(draftPriority)) }),
                'aria-label': t('priority.set'),
                onClick: () => setDraftPriority((current) => nextPriority(current)),
              },
              h(IconFlag),
              h('span', null, t(priorityLabelKey(draftPriority))),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-attach',
                title: t('composer.attach'),
                'aria-label': t('composer.attach'),
                onClick: () => openFilePicker('composer'),
              },
              h(IconImage),
              h('span', null, t('attach.label')),
            ),
            h('span', { className: 'dsh-tq-spacer' }),
            h('button', {
              type: 'button',
              className: 'dsh-tq-add',
              disabled: draft.trim() === '',
              onClick: submit,
            }, t('composer.add')),
          ),
          h('input', {
            ref: fileRef,
            type: 'file',
            accept: 'image/*',
            multiple: true,
            style: { display: 'none' },
            onChange: onFileInput,
          }),
          selectedSummary !== undefined && selectedSummary.running
            ? h('div', { className: 'dsh-tq-hint is-warn' }, t('composer.busy'))
            : null,
          h('div', { className: 'dsh-tq-hint' }, t('composer.hint')),
        ),
      );
    }

    /** Registers the sidebar page, its trigger, and cross-window storage sync. */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'todo-queue: dictionaries');
      ctx.effect(installStyle, 'todo-queue: styles');

      const t = ctx.locale.bind(NS);
      const store = createStore();
      const clientTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const sendPrompt = (request) => ctx.remote.session.prompt(request);
      const openQueue = () => ctx.sidebarRight.openTab(KIND);

      const openSession = (id) => {
        const target = ctx.get('uiWorkspace');
        if (target !== undefined && target !== null && typeof target.openSession === 'function') target.openSession(id);
      };

      const TodoPanelBound = (props) => h(TodoPanel, { ...props, store, sendPrompt, openSession, clientTimeZone });
      const TodoTriggerBound = (props) => h(TodoTrigger, { ...props, store, openQueue });

      ctx.effect(
        () =>
          ctx.sidebarRightTabs.register({
            id: TAB_ID,
            kind: KIND,
            title: () => t('title'),
            guide: [
              {
                id: 'queue',
                order: 30,
                title: () => t('title'),
                description: () => t('guide.description'),
                icon: IconQueue,
              },
            ],
          }),
        'todo-queue: tab type',
      );

      ctx.slots.inject('sidebar.right.pane.tab', () =>
        ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID, locale: NS }, TodoPanelBound),
      );

      ctx.slots.inject('sidebar.right.pane.tab.title', () =>
        ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, TodoTabTitle),
      );

      ctx.slots.inject('conversation.session.header.actions', () =>
        ctx.slots.register(
          { name: 'conversation.session.header.actions', id: 'todo-queue', order: 30, locale: NS },
          TodoTriggerBound,
        ),
      );

      ctx.effect(() => {
        const onStorage = (event) => {
          if (event.key === STORAGE_KEY || event.key === HIDDEN_KEY || event.key === null) store.adopt();
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
      }, 'todo-queue: cross-window sync');
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'remote', 'remote:session', 'sessions'],
      apply,
    };
  },
});
