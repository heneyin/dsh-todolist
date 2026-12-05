/**
 * Client half of the todo-queue bundle.
 *
 * A right-sidebar tab lists task prompts grouped by session. The queue is owned
 * by the browser (localStorage) so notes survive reloads; sending one item calls
 * the shipped `session.prompt` Remote with `mode: 'queue'`, which the Host
 * admits now when the session is idle or right after the current turn when it is
 * busy. Nothing here duplicates Host business logic.
 */
window.__ModuleLoader__.load({
  id: '@local/todo-queue',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** Locale namespace owned by this plugin. */
    const NS = 'todoQueue';
    /** Sidebar page kind: what `sidebarRight.openTab` names. */
    const KIND = 'todo-queue';
    /** Tab type identity, also the key its body registers under. */
    const TAB_ID = '@local/todo-queue';
    /** Browser-local queue document. */
    const STORAGE_KEY = 'dsh.todo-queue.v1';
    /** Manually hidden session groups. */
    const HIDDEN_KEY = 'dsh.todo-queue.hidden.v1';

    const zh = {
      title: '待办队列',
      open: '打开待办队列',
      count: '{count} 条未完成',
      empty: '暂无待办',
      'composer.placeholder': '写一条待办，例如：修复登录页白屏。Shift+Enter 换行，Enter 加入',
      'composer.add': '加入队列',
      'composer.target': '发送到',
      'composer.hint': '点 ▶ 立即发送；该会话正在处理任务时会拒绝发送',
      'composer.attach': '添加图片',
      'image.remove': '移除图片',
      'image.tooLarge': '图片压缩后仍超过大小限制',
      'image.limit': '每条待办最多 4 张图片',
      'image.failed': '无法读取这张图片',
      'image.full': '待办图片占用空间已满，请先删除一些图片',
      'storage.full': '浏览器存储已满，改动可能未保存',
      'inline.add': '添加待办',
      'inline.placeholder': '写一条待办，Enter 加入这个会话',
      'inline.hint': 'Enter 加入 · Shift+Enter 换行 · Esc 关闭',
      'picker.placeholder': '搜索会话或工作区',
      'picker.empty': '没有匹配的会话',
      'picker.other': '未归入工作区',
      'workspace.other': '未归入工作区',
      'session.current': '当前',
      'session.busy': '运行中',
      'session.hide': '隐藏会话',
      'fold.session': '已折叠 {count} 条已完成',
      'hidden.summary': '已隐藏 {count} 个会话：',
      'hidden.showAll': '全部显示',
      'row.send': '发送并执行',
      'row.sending': '发送中…',
      'row.remove': '删除',
      'meta.created': '创建 {time}',
      'meta.done': '完成 {time}',
      'time.today': '今天',
      'time.yesterday': '昨天',
      'edit.hint': 'Enter 保存 · Esc 取消',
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
      'empty.body': '把想到的修复点写在上面的输入框里，随时发送给会话执行。',
      'send.failed': '发送失败',
      'send.busy': '该会话正在处理任务，稍后再发送',
      'trigger.empty': '待办队列为空',
    };

    const en = {
      title: 'Task queue',
      open: 'Open task queue',
      count: '{count} open',
      empty: 'Nothing queued',
      'composer.placeholder': 'Write a task prompt, e.g. fix the blank login page. Shift+Enter for a new line',
      'composer.add': 'Add',
      'composer.target': 'Send to',
      'composer.hint': 'Press ▶ to send now; a busy session refuses new tasks until it is idle.',
      'composer.attach': 'Add image',
      'image.remove': 'Remove image',
      'image.tooLarge': 'Image is still too large after compression',
      'image.limit': 'Up to 4 images per task',
      'image.failed': 'Could not read this image',
      'image.full': 'Image storage for the queue is full; remove some images first',
      'storage.full': 'Browser storage is full; changes may not be saved',
      'inline.add': 'Add task',
      'inline.placeholder': 'Write a task for this session, Enter to add',
      'inline.hint': 'Enter adds · Shift+Enter newline · Esc closes',
      'picker.placeholder': 'Search sessions or workspaces',
      'picker.empty': 'No matching sessions',
      'picker.other': 'Other sessions',
      'workspace.other': 'Other sessions',
      'session.current': 'Current',
      'session.busy': 'Running',
      'session.hide': 'Hide session',
      'fold.session': 'Collapsed {count} completed',
      'hidden.summary': 'Hidden sessions ({count}):',
      'hidden.showAll': 'Show all',
      'row.send': 'Send and run',
      'row.sending': 'Sending…',
      'row.remove': 'Delete',
      'meta.created': 'Created {time}',
      'meta.done': 'Done {time}',
      'time.today': 'Today',
      'time.yesterday': 'Yesterday',
      'edit.hint': 'Enter saves · Esc cancels',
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
      'empty.body': 'Write the next fix in the box above and send it to the session whenever you are ready.',
      'send.failed': 'Sending failed',
      'send.busy': 'This session is busy; send again when it is idle',
      'trigger.empty': 'Task queue is empty',
    };

    const CSS = `
.dsh-tq { display:flex; flex-direction:column; height:100%; min-height:0; box-sizing:border-box; padding:12px 12px 8px; gap:10px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.45; }
.dsh-tq * { box-sizing:border-box; }
.dsh-tq-head { display:flex; align-items:center; gap:8px; flex:none; }
.dsh-tq-title { display:flex; align-items:center; gap:6px; font-weight:600; font-size:13px; }
.dsh-tq-title-icon { flex:none; display:flex; color:var(--dsw-alias-brand-primary); }
.dsh-tq-tabtitle { display:inline-flex; align-items:center; gap:5px; min-width:0; }
.dsh-tq-tabtitle-icon { flex:none; display:flex; color:currentColor; }
.dsh-tq-tabtitle-text { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-count { color:var(--dsw-alias-label-secondary); font-size:11.5px; }
.dsh-tq-spacer { flex:1; }
.dsh-tq-link { border:0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11.5px; cursor:pointer; padding:2px 6px; border-radius:6px; }
.dsh-tq-link:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-composer { flex:none; display:flex; flex-direction:column; gap:8px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); border-radius:10px; padding:8px; }
.dsh-tq-composer:focus-within { border-color:var(--dsw-alias-border-l2); }
.dsh-tq-input { width:100%; min-height:52px; max-height:160px; resize:none; border:0; outline:none; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:1.5; padding:0; }
.dsh-tq-input::placeholder { color:var(--dsw-alias-label-secondary); }
.dsh-tq-foot { display:flex; align-items:center; gap:6px; }
.dsh-tq-target { flex:1; min-width:0; height:26px; display:flex; align-items:center; gap:5px; padding:0 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; cursor:pointer; text-align:left; }
.dsh-tq-target:hover { border-color:var(--dsw-alias-border-l2); }
.dsh-tq-target[aria-expanded="true"] { border-color:var(--dsw-alias-brand-primary); }
.dsh-tq-target-ws { flex:none; max-width:44%; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-target-sep { flex:none; color:var(--dsw-alias-label-secondary); opacity:.55; }
.dsh-tq-target-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-chevron { flex:none; display:flex; color:var(--dsw-alias-label-secondary); transition:transform .12s; }
.dsh-tq-target[aria-expanded="true"] .dsh-tq-chevron { transform:rotate(180deg); }
.dsh-tq-picker { display:flex; flex-direction:column; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-overlay); overflow:hidden; }
.dsh-tq-search-row { display:flex; align-items:center; gap:6px; padding:6px 8px; border-bottom:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.dsh-tq-search { flex:1; min-width:0; height:20px; border:0; outline:none; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; padding:0; }
.dsh-tq-search::placeholder { color:var(--dsw-alias-label-secondary); }
.dsh-tq-picker-list { max-height:min(224px, 38vh); overflow-y:auto; display:flex; flex-direction:column; gap:2px; padding:4px; }
.dsh-tq-picker-group { display:flex; flex-direction:column; gap:1px; }
.dsh-tq-picker-group-title { padding:4px 6px 2px; font-size:10.5px; font-weight:600; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-picker-row { display:flex; align-items:center; gap:6px; width:100%; padding:5px 6px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; text-align:left; cursor:pointer; }
.dsh-tq-picker-row:hover, .dsh-tq-picker-row[data-highlight="true"] { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-picker-row[data-selected="true"] { color:var(--dsw-alias-brand-primary); }
.dsh-tq-picker-row-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-dot { flex:none; width:6px; height:6px; border-radius:999px; background:var(--dsw-alias-state-success-primary); }
.dsh-tq-picker-empty { padding:10px 8px; font-size:11.5px; color:var(--dsw-alias-label-secondary); }
.dsh-tq-add { flex:none; height:26px; padding:0 10px; border:0; border-radius:8px; background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); font:inherit; font-size:12px; font-weight:600; cursor:pointer; }
.dsh-tq-add:disabled { opacity:.45; cursor:default; }
.dsh-tq-hint { color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.5; }
.dsh-tq-list { flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:14px; padding-right:2px; }
.dsh-tq-workspace { display:flex; flex-direction:column; gap:6px; }
.dsh-tq-workspace-head { display:flex; align-items:baseline; gap:5px; min-width:0; padding:0 2px; }
.dsh-tq-workspace-icon { flex:none; display:flex; align-self:center; color:var(--dsw-alias-label-secondary); }
.dsh-tq-workspace-title { flex:0 1 auto; max-width:56%; min-width:0; font-size:13.5px; line-height:1.35; font-weight:600; color:var(--dsw-alias-label-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-workspace-sep { flex:none; font-size:11px; color:var(--dsw-alias-label-secondary); opacity:.5; }
.dsh-tq-workspace-path { flex:1 1 auto; min-width:0; font-size:11px; line-height:1.35; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsh-tq-workspace-count { flex:none; align-self:center; margin-left:auto; font-size:11px; color:var(--dsw-alias-label-secondary); border:1px solid var(--dsw-alias-border-l1); border-radius:999px; padding:0 6px; line-height:18px; }
.dsh-tq-sessions { display:flex; flex-direction:column; gap:8px; padding-left:8px; border-left:1px solid var(--dsw-alias-border-l1); }
.dsh-tq-group { display:flex; flex-direction:column; gap:2px; }
.dsh-tq-group-head { display:flex; align-items:center; gap:6px; padding:0 2px 3px; min-width:0; }
.dsh-tq-group-title { flex:1 1 auto; font-size:11.5px; font-weight:600; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
.dsh-tq-group-count { flex:none; font-size:10.5px; color:var(--dsw-alias-label-secondary); border:1px solid var(--dsw-alias-border-l1); border-radius:999px; padding:0 6px; line-height:16px; }
.dsh-tq-addtodo { align-self:flex-start; display:inline-flex; align-items:center; gap:4px; margin:1px 0 0 2px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11.5px; padding:3px 6px; cursor:pointer; }
.dsh-tq-addtodo:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-inline { display:flex; flex-direction:column; gap:4px; padding:2px 0 0 2px; }
.dsh-tq-inline-input { width:100%; resize:none; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:1.5; padding:6px 8px; outline:none; }
.dsh-tq-inline-input:focus { border-color:var(--dsw-alias-brand-primary); }
.dsh-tq-inline-hint { font-size:10.5px; color:var(--dsw-alias-label-secondary); }
.dsh-tq-inline-hint.is-error { color:var(--dsw-alias-state-error-primary); }
.dsh-tq-inline-foot { display:flex; align-items:center; gap:6px; }
.dsh-tq-attach { flex:none; width:26px; height:26px; padding:0; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-attach:hover { border-color:var(--dsw-alias-border-l2); color:var(--dsw-alias-label-primary); }
.dsh-tq-thumbs { display:flex; flex-wrap:wrap; gap:4px; }
.dsh-tq-thumb { position:relative; width:44px; height:44px; border-radius:6px; overflow:hidden; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
.dsh-tq-thumb-remove { position:absolute; top:1px; right:1px; width:14px; height:14px; padding:0; border:0; border-radius:999px; background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); display:flex; align-items:center; justify-content:center; cursor:pointer; opacity:0; transition:opacity .12s; }
.dsh-tq-thumb:hover .dsh-tq-thumb-remove { opacity:1; }
.dsh-tq-warn { font-size:10.5px; color:var(--dsw-alias-state-error-primary); }
.dsh-tq-busy { flex:none; font-size:10.5px; color:var(--dsw-alias-state-success-primary); }
.dsh-tq-hide { flex:none; width:18px; height:18px; padding:0; border:0; border-radius:4px; background:transparent; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; justify-content:center; cursor:pointer; opacity:0; transition:opacity .12s; }
.dsh-tq-group:hover .dsh-tq-hide, .dsh-tq-group:focus-within .dsh-tq-hide { opacity:1; }
.dsh-tq-hide:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-folded-note { font-size:10.5px; color:var(--dsw-alias-label-secondary); padding:0 2px 2px; }
.dsh-tq-hidden { display:flex; flex-wrap:wrap; align-items:center; gap:4px; margin-top:6px; padding:8px 2px 2px; border-top:1px solid var(--dsw-alias-border-l1); font-size:10.5px; color:var(--dsw-alias-label-secondary); }
.dsh-tq-row { display:flex; align-items:flex-start; gap:4px; padding:5px 4px; border-radius:8px; }
.dsh-tq-row:hover { background:var(--dsw-alias-bg-layer-1); }
.dsh-tq-row[data-dragging="true"] { opacity:.5; }
.dsh-tq-grip { flex:none; width:10px; height:18px; margin-top:2px; display:flex; align-items:center; justify-content:center; color:var(--dsw-alias-label-secondary); opacity:0; cursor:grab; }
.dsh-tq-row:hover .dsh-tq-grip { opacity:.75; }
.dsh-tq-check { flex:none; width:16px; height:16px; margin-top:2px; padding:0; border:1px solid var(--dsw-alias-border-l2); border-radius:5px; background:transparent; color:var(--dsw-alias-bg-base); display:flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-check[data-done="true"] { background:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); }
.dsh-tq-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.dsh-tq-text { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12.5px; line-height:1.5; }
.dsh-tq-textline { display:flex; align-items:flex-start; gap:3px; min-width:0; }
.dsh-tq-textline .dsh-tq-text { flex:1; min-width:0; }
.dsh-tq-textline .dsh-tq-edit { flex:1; min-width:0; }
.dsh-tq-pri { flex:none; width:14px; height:15px; margin-top:2px; padding:0; border:0; border-radius:4px; background:transparent; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-pri:hover { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-pri[data-priority="high"] { color:var(--dsw-alias-state-error-primary); }
.dsh-tq-pri[data-priority="low"] { color:var(--dsw-alias-state-idle-primary); }
.dsh-tq-pri-pick { flex:none; width:26px; height:26px; padding:0; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-pri-pick:hover { border-color:var(--dsw-alias-border-l2); color:var(--dsw-alias-label-primary); }
.dsh-tq-pri-pick[data-priority="high"] { color:var(--dsw-alias-state-error-primary); border-color:var(--dsw-alias-state-error-primary); }
.dsh-tq-pri-pick[data-priority="low"] { color:var(--dsw-alias-state-idle-primary); }
.dsh-tq-edit { width:100%; resize:none; border:1px solid var(--dsw-alias-brand-primary); border-radius:8px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:12.5px; line-height:1.5; padding:6px 8px; outline:none; }
.dsh-tq-editbar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:4px; }
.dsh-tq-pri-seg { display:inline-flex; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; overflow:hidden; }
.dsh-tq-pri-opt { border:0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; line-height:1.5; padding:3px 8px; cursor:pointer; }
.dsh-tq-pri-opt + .dsh-tq-pri-opt { border-left:1px solid var(--dsw-alias-border-l1); }
.dsh-tq-pri-opt[data-priority="high"] { color:var(--dsw-alias-state-error-primary); }
.dsh-tq-pri-opt[data-priority="low"] { color:var(--dsw-alias-state-idle-primary); }
.dsh-tq-pri-opt[data-active="true"] { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-pri-opt[data-active="true"][data-priority="normal"] { color:var(--dsw-alias-label-primary); }
.dsh-tq-edit-hint { font-size:10.5px; color:var(--dsw-alias-label-secondary); }
.dsh-tq-move { display:flex; flex-direction:column; gap:4px; margin-top:4px; padding:4px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-overlay); }
.dsh-tq-move-search { display:flex; align-items:center; gap:6px; padding:4px 6px; border-bottom:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.dsh-tq-move-list { max-height:180px; overflow-y:auto; display:flex; flex-direction:column; gap:2px; }
.dsh-tq-move-row { display:flex; align-items:center; gap:6px; width:100%; padding:4px 6px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; text-align:left; cursor:pointer; }
.dsh-tq-move-row:hover, .dsh-tq-move-row[data-active="true"] { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-move-row:disabled { opacity:.45; cursor:default; }
.dsh-tq-group[data-drop="true"] { outline:1px dashed var(--dsw-alias-brand-primary); outline-offset:2px; border-radius:8px; }
.dsh-tq-row[data-moved="true"] { animation:dsh-tq-moved 1.2s ease-out; }
@keyframes dsh-tq-moved { from { background:var(--dsw-alias-bg-layer-2); } to { background:transparent; } }
.dsh-tq-text.is-clamped { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:4; overflow:hidden; cursor:pointer; }
.dsh-tq-row[data-done="true"] .dsh-tq-text { color:var(--dsw-alias-label-secondary); text-decoration:line-through; }
.dsh-tq-note { font-size:11px; color:var(--dsw-alias-label-secondary); }
.dsh-tq-meta { display:flex; align-items:center; gap:4px; font-size:10.5px; line-height:1.4; color:var(--dsw-alias-label-secondary); opacity:.9; }
.dsh-tq-meta > span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.dsh-tq-meta-sep { flex:none; opacity:.6; }
.dsh-tq-note.is-error { color:var(--dsw-alias-state-error-primary); overflow-wrap:anywhere; }
.dsh-tq-actions { flex:none; display:flex; align-items:center; gap:1px; opacity:0; transition:opacity .12s; }
.dsh-tq-row:hover .dsh-tq-actions, .dsh-tq-row:focus-within .dsh-tq-actions { opacity:1; }
.dsh-tq-icon { width:22px; height:22px; padding:0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-icon:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-icon:disabled { opacity:.4; cursor:default; }
.dsh-tq-sendbtn { flex:none; width:22px; height:22px; margin-top:-2px; padding:0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-brand-primary); display:flex; align-items:center; justify-content:center; cursor:pointer; }
.dsh-tq-sendbtn:hover { background:var(--dsw-alias-bg-layer-2); }
.dsh-tq-sendbtn:disabled { color:var(--dsw-alias-label-secondary); opacity:.4; cursor:default; }
.dsh-tq-empty { flex:1; min-height:0; display:flex; flex-direction:column; gap:4px; padding:16px 4px; }
.dsh-tq-empty-title { font-size:12.5px; font-weight:600; }
.dsh-tq-empty-body { font-size:11.5px; color:var(--dsw-alias-label-secondary); }
.dsh-tq-trigger { position:relative; display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; padding:0; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.dsh-tq-trigger:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.dsh-tq-badge { position:absolute; top:-3px; right:-4px; min-width:15px; height:15px; padding:0 4px; border-radius:999px; background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); font-size:9.5px; font-weight:700; line-height:15px; text-align:center; box-shadow:0 0 0 1.5px var(--dsw-alias-bg-base); }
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
      const composerRef = React.useRef(null);
      const inlineRef = React.useRef(null);
      const editRef = React.useRef(null);
      const moveRef = React.useRef(null);
      const flashTimer = React.useRef(null);
      const fileRef = React.useRef(null);
      const dragId = React.useRef(undefined);
      const previousSession = React.useRef(sessionId);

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
            const haystack = (title + '\n' + workspaceTitle + '\n' + (summary !== undefined && summary.cwd ? summary.cwd : '') + '\n' + id).toLowerCase();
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

      function choose(id) {
        setTarget(id);
        setPickerOpen(false);
        setQuery('');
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
        setMoveFor((current) => (current === item.id ? undefined : item.id));
      }

      function chooseMove(sessionId) {
        if (moveFor === undefined || moveItem === undefined) return;
        if (moveItem.sessionId === sessionId) return;
        if (store.moveToSession(moveFor, sessionId)) flashMoved(moveFor);
        setMoveFor(undefined);
        setMoveQuery('');
      }

      function onMoveKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setMoveFor(undefined);
          setMoveQuery('');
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
          if (result.image === undefined) {
            if (error === undefined) error = result.reason;
            continue;
          }
          const outcome = store.addImage(targetId, result.image);
          if (outcome === 'ok') continue;
          if (error === undefined) error = outcome;
          break;
        }
        if (error !== undefined) setEditImageError(error);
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
        setEditDraft(item.text);
        setEditImageError(undefined);
        setEditingId(item.id);
      }

      function commitEdit() {
        const text = editDraft.trim();
        if (text !== '' && editingId !== undefined) store.setText(editingId, text);
        setEditingId(undefined);
      }

      function cancelEdit() {
        setEditingId(undefined);
      }

      async function send(item) {
        if (sending[item.id] === true) return;
        const summary = byId[item.sessionId];
        if (summary !== undefined && summary.running === true) {
          setErrors((current) => ({ ...current, [item.id]: t('send.busy') }));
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
            setErrors((current) => ({ ...current, [item.id]: message }));
          }
        } catch (error) {
          setErrors((current) => ({
            ...current,
            [item.id]: error !== undefined && error !== null && error.message ? String(error.message) : t('send.failed'),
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
        const error = errors[item.id];
        const sessionBusy = byId[item.sessionId] !== undefined && byId[item.sessionId].running === true;
        const isLong = item.text.length > 260 || item.text.split('\n').length > 4;
        const isExpanded = expanded[item.id] === true;
        const timeLabels = { today: t('time.today'), yesterday: t('time.yesterday') };
        return h(
          'div',
          {
            key: item.id,
            className: 'dsh-tq-row',
            'data-done': item.done ? 'true' : 'false',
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
            'span',
            {
              className: 'dsh-tq-grip',
              draggable: true,
              title: t('row.drag'),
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
          h('button', {
            type: 'button',
            className: 'dsh-tq-check',
            'data-done': item.done ? 'true' : 'false',
            'aria-label': t('row.toggle'),
            'aria-pressed': item.done,
            title: t('row.toggle'),
            onClick: () => store.setDone(item.id, !item.done),
          }, item.done ? h(IconCheck) : null),
          h(
            'button',
            {
              type: 'button',
              className: 'dsh-tq-sendbtn',
              title: sessionBusy ? t('send.busy') : t('row.send'),
              'aria-label': sessionBusy ? t('send.busy') : t('row.send'),
              disabled: item.done || isSending,
              onClick: () => {
                void send(item);
              },
            },
            h(IconSend),
          ),
          h(
            'div',
            { className: 'dsh-tq-main' },
            h(
              'div',
              { className: 'dsh-tq-textline' },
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
              ),
              editingId === item.id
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
                        cancelEdit();
                        return;
                      }
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        commitEdit();
                      }
                    },
                    onPaste: (event) => onPasteImages(event, 'edit'),
                    onBlur: () => commitEdit(),
                  })
                : h(
                    'div',
                    {
                      className: 'dsh-tq-text' + (isLong && !isExpanded ? ' is-clamped' : ''),
                      title: isLong && !isExpanded ? t('row.expand') : undefined,
                      onClick: isLong
                        ? () => setExpanded((current) => ({ ...current, [item.id]: !isExpanded }))
                        : undefined,
                      onDoubleClick: () => startEdit(item),
                    },
                    item.text,
                  ),
            ),
            moveFor === item.id && editingId !== item.id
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
                      onChange: (event) => setMoveQuery(event.target.value),
                      onKeyDown: onMoveKeyDown,
                    }),
                  ),
                  movePicker.flat.length === 0
                    ? h('div', { className: 'dsh-tq-picker-empty' }, t('move.empty'))
                    : h(
                        'div',
                        { className: 'dsh-tq-move-list' },
                        movePicker.groups.map((group) =>
                          h(
                            'div',
                            { key: group.key === '' ? 'other' : group.key, className: 'dsh-tq-picker-group' },
                            h('div', { className: 'dsh-tq-picker-group-title' }, group.title),
                            group.items.map((entry) =>
                              h(
                                'button',
                                {
                                  key: entry.id,
                                  type: 'button',
                                  className: 'dsh-tq-move-row',
                                  'data-current': entry.id === item.sessionId ? 'true' : 'false',
                                  'data-active': entry.id === moveActiveId ? 'true' : 'false',
                                  disabled: entry.id === item.sessionId,
                                  title: entry.title,
                                  onClick: () => chooseMove(entry.id),
                                },
                                h('span', { className: 'dsh-tq-picker-row-title' }, entry.title),
                                entry.running ? h('span', { className: 'dsh-tq-dot' }) : null,
                              ),
                            ),
                          ),
                        ),
                      ),
                )
              : null,
            editingId === item.id
              ? h(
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
                  ),
                  h(
                    'div',
                    { className: 'dsh-tq-pri-seg' },
                    ['high', 'normal', 'low'].map((level) =>
                      h(
                        'button',
                        {
                          key: level,
                          type: 'button',
                          className: 'dsh-tq-pri-opt',
                          'data-priority': level,
                          'data-active': item.priority === level ? 'true' : 'false',
                          title: t(priorityLabelKey(level)),
                          onClick: () => store.setPriority(item.id, level),
                        },
                        t(priorityLabelKey(level)),
                      ),
                    ),
                  ),
                  h('span', { className: 'dsh-tq-edit-hint' }, t('edit.hint')),
                )
              : null,
            editingId === item.id && editImageError !== undefined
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
                { title: formatFullTime(item.createdAt) },
                t('meta.created', { time: formatShortTime(item.createdAt, timeLabels) }),
              ),
              item.done && typeof item.doneAt === 'number' ? h('span', { className: 'dsh-tq-meta-sep' }, '·') : null,
              item.done && typeof item.doneAt === 'number'
                ? h(
                    'span',
                    { title: formatFullTime(item.doneAt) },
                    t('meta.done', { time: formatShortTime(item.doneAt, timeLabels) }),
                  )
                : null,
            ),
            isSending ? h('div', { className: 'dsh-tq-note' }, t('row.sending')) : null,
            error !== undefined ? h('div', { className: 'dsh-tq-note is-error' }, error) : null,
          ),
          editingId === item.id
            ? null
            : h(
                'div',
                { className: 'dsh-tq-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-tq-icon',
                  title: t('row.up'),
                  'aria-label': t('row.up'),
                  onClick: () => store.moveWithinGroup(item.id, -1),
                }, h(IconUp)),
                h('button', {
                  type: 'button',
                  className: 'dsh-tq-icon',
                  title: t('row.down'),
                  'aria-label': t('row.down'),
                  onClick: () => store.moveWithinGroup(item.id, 1),
                }, h(IconDown)),
                h('button', {
                  type: 'button',
                  className: 'dsh-tq-icon',
                  title: t('row.move'),
                  'aria-label': t('row.move'),
                  onClick: () => openMove(item),
                }, h(IconMove)),
                h('button', {
                  type: 'button',
                  className: 'dsh-tq-icon',
                  title: t('row.edit'),
                  'aria-label': t('row.edit'),
                  onClick: () => startEdit(item),
                }, h(IconPencil)),
                h('button', {
                  type: 'button',
                  className: 'dsh-tq-icon',
                  title: t('row.remove'),
                  'aria-label': t('row.remove'),
                  onClick: () => store.remove(item.id),
                }, h(IconClose)),
              ),
        );
      }

      return h(
        'div',
        { className: 'dsh-tq' },
        h(
          'div',
          { className: 'dsh-tq-head' },
          h('span', { className: 'dsh-tq-title' }, h('span', { className: 'dsh-tq-title-icon' }, h(IconQueue)), t('title')),
          h('span', { className: 'dsh-tq-count' }, openCount > 0 ? t('count', { count: openCount }) : t('empty')),
          h('span', { className: 'dsh-tq-spacer' }),
          doneCount > 0
            ? h('button', { type: 'button', className: 'dsh-tq-link', onClick: () => store.clearDone() }, t('clearDone'))
            : null,
        ),
        state.writeError === true ? h('div', { className: 'dsh-tq-warn' }, t('storage.full')) : null,
        groups.length === 0
          ? h(
              'div',
              { className: 'dsh-tq-empty' },
              h('div', { className: 'dsh-tq-empty-title' }, t('empty.title')),
              h('div', { className: 'dsh-tq-empty-body' }, t('empty.body')),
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
                      'span',
                      {
                        className: 'dsh-tq-workspace-title',
                        title: workspaceGroup.path !== '' ? workspaceGroup.path : workspaceGroup.title,
                      },
                      workspaceGroup.title,
                    ),
                    workspaceGroup.path !== ''
                      ? h('span', { className: 'dsh-tq-workspace-sep' }, '·')
                      : null,
                    workspaceGroup.path !== ''
                      ? h(
                          'span',
                          { className: 'dsh-tq-workspace-path', title: workspaceGroup.path },
                          workspaceGroup.path,
                        )
                      : null,
                    h('span', { className: 'dsh-tq-workspace-count' }, String(workspaceOpen)),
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
                        { key: group.sessionId, className: 'dsh-tq-group', 'data-drop': dropTarget === group.sessionId ? 'true' : 'false' },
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
                          h('span', { className: 'dsh-tq-group-title', title: sessionTitle }, sessionTitle),
                          h('span', { className: 'dsh-tq-group-count' }, String(groupOpen)),
                          summary !== undefined && summary.running
                            ? h('span', { className: 'dsh-tq-busy' }, t('session.busy'))
                            : null,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'dsh-tq-hide',
                              title: t('session.hide'),
                              'aria-label': t('session.hide'),
                              onClick: () => store.hideSession(group.sessionId),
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
                                    setInlineFor(undefined);
                                    setInlineDraft('');
                                    setInlineImages([]);
                                    setInlinePriority('normal');
                                    setInlineImageError(undefined);
                                    return;
                                  }
                                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) {
                                    return;
                                  }
                                  event.preventDefault();
                                  const text = inlineDraft.trim();
                                  if (text === '') return;
                                  if (!store.add(group.sessionId, text, inlineImages, inlinePriority)) {
                                    setInlineImageError('full');
                                    return;
                                  }
                                  setInlineDraft('');
                                  setInlineImages([]);
                                  setInlinePriority('normal');
                                  setInlineImageError(undefined);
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
                                ),
                                h('div', { className: 'dsh-tq-inline-hint' }, t('inline.hint')),
                              ),
                            )
                          : h(
                              'button',
                              {
                                type: 'button',
                                className: 'dsh-tq-addtodo',
                                title: t('inline.add') + ' · ' + sessionTitle,
                                onClick: () => {
                                  setInlineDraft('');
                                  setInlineImages([]);
                                  setInlinePriority('normal');
                                  setInlineImageError(undefined);
                                  setInlineFor(group.sessionId);
                                },
                              },
                              '+ ' + t('inline.add'),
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
                          onClick: () => store.showSession(entry.sessionId),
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
                    onChange: (event) => setQuery(event.target.value),
                    onKeyDown: onSearchKeyDown,
                  }),
                ),
                pickerFlat.length === 0
                  ? h('div', { className: 'dsh-tq-picker-empty' }, t('picker.empty'))
                  : h(
                      'div',
                      { className: 'dsh-tq-picker-list' },
                      pickerGroups.map((group) =>
                        h(
                          'div',
                          { key: group.key === '' ? 'other' : group.key, className: 'dsh-tq-picker-group' },
                          h('div', { className: 'dsh-tq-picker-group-title' }, group.title),
                          group.items.map((item) =>
                            h(
                              'button',
                              {
                                key: item.id,
                                type: 'button',
                                className: 'dsh-tq-picker-row',
                                'data-selected': item.id === selected ? 'true' : 'false',
                                'data-highlight': item.id === activeId ? 'true' : 'false',
                                title: group.title + ' / ' + item.title,
                                onClick: () => choose(item.id),
                              },
                              h('span', { className: 'dsh-tq-picker-row-title' }, item.title),
                              item.id === sessionId
                                ? h('span', { className: 'dsh-tq-busy' }, t('session.current'))
                                : null,
                              item.running ? h('span', { className: 'dsh-tq-dot' }) : null,
                              item.id === selected ? h(IconCheck) : null,
                            ),
                          ),
                        ),
                      ),
                    ),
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
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-tq-target',
                title:
                  t('composer.target') +
                  ' · ' +
                  (selectedWorkspace !== undefined ? selectedWorkspace.title + ' / ' : '') +
                  selectedTitle,
                'aria-label': t('composer.target'),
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
            ? h('div', { className: 'dsh-tq-hint' }, t('session.busy') + ' · ' + t('composer.hint'))
            : h('div', { className: 'dsh-tq-hint' }, t('composer.hint')),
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
                description: () => t('composer.hint'),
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
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'remote', 'remote.session', 'sessions'],
      apply,
    };
  },
});
