# 任务队列（todo-queue）— DSH 插件

在右侧边栏维护一份按会话分组的待办队列：vibecoding 或自测中发现的问题可以先记成任务提示词，
等想处理时点一下「发送」，插件会把它作为用户消息发送到对应会话执行；会话正在跑别的任务时，
消息会排队，当前回合结束后自动开始执行。

## 打开方式

- 会话标题栏右侧新增一个「清单」图标（带未完成数量角标），点一下打开右栏的「待办队列」标签；
- 或者展开右侧边栏 → 点标签栏的 `+` 打开向导页 → 选「待办队列」。

## 功能

| 能力 | 说明 |
| --- | --- |
| 两级分组 | 一级是工作区（显示工作区名与目录路径，未归入工作区的会话单独一栏），二级是会话（会话标题、未完成数、运行中标记）；当前会话所在工作区与当前会话排最前 |
| 快速记录 | 输入框固定在面板底部；每个会话分组末尾还有「+ 添加待办」，展开后 `Enter` 直接加到该会话，不用先切换目标（`Shift+Enter` 换行、`Esc` 关闭） |
| 目标会话选择 | 目标选择器按**工作区**分组（工作区名作为分组头，未归入工作区的会话单独成组），**排除已归档会话**；支持**搜索**会话标题、工作区名与路径；`↑/↓` 高亮、`Enter` 选中、`Esc` 关闭，当前会话与运行中状态均有标记 |
| 一键发送 | 行右侧纸飞机按钮，调用内置 `session.prompt`（`mode: 'queue'`）投递：空闲立即执行，忙碌则排在当前任务之后 |
| 完成状态 | 发送成功自动划掉；也可点左侧方框手动勾选/恢复；「清空已完成」批量清理 |
| 修改 / 排序 | 行悬停出现铅笔按钮（或双击文字）原地改内容，`Enter` 保存、`Shift+Enter` 换行、`Esc` 取消、失焦自动保存 |
| 调整顺序 | 行左侧手柄可拖动排序，也可以用 ↑ / ↓ 按钮在同一会话分组内上下移动 |
| 持久化 | 队列存在浏览器 `localStorage`（`dsh.todo-queue.v1`），刷新/重开页面不丢；多窗口之间同步 |

## 结构

```
todo-queue/
  package.json        # bundle 清单：dsh.bundle.patch + dsh.client
  cordis.patch.yml    # 插入 todo-queue 行
  index.js            # Host 半边（客户端自足，仅保留 bundle 行）
  client.js           # 右栏面板、分组/排序/发送逻辑
  locale/zh.json      # 插件管理器中显示的中文标题与描述
  locale/en.json
  icon.svg
test/smoke.mjs        # 模块与注册冒烟测试：node test/smoke.mjs
```

## 实现要点

- **不重复实现 Host 逻辑**：发送直接复用 DSH 内置的 `ctx.remote.session.prompt`（`mode: 'queue'`），
  由 Host 负责空闲即执行、忙碌排队，插件不自己轮询会话状态、不注入自定义会话事件。
- **只注册扩展点**：`ctx.sidebarRightTabs.register` + `sidebar.right.pane.tab`（面板）、
  `conversation.session.header.actions`（入口按钮），样式用 `--dsw-alias-*` 主题变量，文案走 `ctx.locale`。
- **资源随插件卸载**：样式表、字典、跨窗口监听都注册在 `ctx.effect` 里并返回清理函数。

## 安装状态

已通过 `plugin_manager` 安装到 `web` profile（`@local/todo-queue` → 本目录）。
首次安装/替换后需要让 Host 与页面加载新模块：先刷新页面；若标题栏没有出现清单图标，再重启 `dsh web`。
之后改 `client.js` 不需要重启：在插件管理器里把 `todo-queue` 条目关掉再开启，Host 会重新编排客户端模块并经 HMR 推送到页面。
