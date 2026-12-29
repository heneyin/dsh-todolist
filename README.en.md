# Todo queue — a DeepSeek Harness plugin

[中文](README.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT License](LICENSE)

Keep a queue of task prompts and reference images in the right sidebar of DeepSeek Harness (DSH), organized by workspace and session. Jot a task while you are busy, then press send when its target session is idle. The task is delivered as a user message to that session; if the target is still running, the plugin asks you to wait instead of sending.

## Requirements

- DeepSeek Harness `0.4.0-rc.1` is the tested baseline. `package.json` intentionally does not declare `engines.dsh`: try a DSH upgrade first and fix it when a concrete error appears.
- Node.js `>=22.19.0` is needed for development and tests only. The plugin has no build step and no third-party runtime dependencies.

## Install

### From GitHub

Open the **Plugins** page in DSH, choose **Add plugin**, and enter:

```text
https://github.com/heneyin/dsh-todolist
```

Or install it into a profile from the DSH CLI (replace `web` with your profile name; DSH Desktop's default profile is `desktop`):

```powershell
dsh plugin --profile web add github:heneyin/dsh-todolist
```

The repository root is the package, so no build is required. After installation, enable `dsh-plugin-todo-queue` on the Plugins page and reload the DSH page. If the entry still does not appear, restart DSH. The npm package name is `dsh-plugin-todo-queue`; until an npm release is published, use the GitHub address above.

### Local development install

Enter the absolute path of your checkout in **Add plugin**, or link it with the CLI:

```powershell
dsh plugin --profile web add link:D:/path/to/dsh-todolist
```

## Use

- Open the queue from the list icon in the session title bar, or from `+` in the right sidebar and then **Task queue**.
- Type a task, choose an idle target session, set its priority, and attach up to four images if useful. You can also add directly to a session group or paste an image into the composer.
- Press **Send and run** on a row. Sending is refused while the target session is running. When the request succeeds, the row is marked done and DSH opens the target session.
- Hover or use the `···` menu for edit, move, reorder, and delete. Drag rows or session cards for reordering and moving. Completed tasks can be cleared in bulk.
- The panel is localized in Chinese and English, follows the DSH theme, and supports keyboard focus and reduced motion. See the [Chinese README](README.md#功能) for the complete feature reference.

## Data and privacy

- **Browser-local storage.** Task text, completion state, priority, timestamps, hidden session ids, and image attachments live in the current browser page's `localStorage` under `dsh.todo-queue.v1` and `dsh.todo-queue.hidden.v1`. Picked images are converted to JPEG (longest edge at most 1200px) and stored as Base64 inside the task. These storage key names predate the public package name and are intentionally kept stable across upgrades.
- **Explicit send only.** The plugin calls DSH's `ctx.remote.session.prompt` with `mode: 'queue'` only after you click a row's send button and only when its target session is idle. Busy sessions are refused in the panel; there is no background retry. Once accepted, the task becomes an ordinary user message in that session and is subject to its model, permission, and approval policies. Do not queue content you do not want that session or its model to receive.
- **No extra network access.** The plugin makes no network requests of its own, loads no remote scripts, collects no telemetry, and has no server-side component.
- **Sync and retention.** Open windows and tabs of the same browser origin sync through the `storage` event. Nothing syncs across browsers or devices. Clearing site data, switching browsers, or removing the browser storage deletes the queue; this version has no import/export or backup feature. Data is stored as local plaintext, bounded by the browser's `localStorage` quota; a failed write is surfaced in the panel.

## Compatibility

- Verified on DeepSeek Harness Desktop `0.4.0-rc.1`; the repository test suite passes there.
- `package.json` declares neither `engines.dsh` nor a DSH `peerDependencies` gate. After a DSH upgrade, try loading the plugin first and fix any actual client slot, service key, or Remote contract error.
- Uses the DSH `0.4` associated-service key form (`remote:session`). `WorkspaceView.path` still names the main directory of a Workspace's default environment and the client `useWorkspaces` snapshot remains compatible. Compatibility with DSH `0.3.x` and future `0.5.x` releases is not claimed.

## Development

```powershell
npm run check                          # syntax checks for all scripts
npm test                               # smoke, component, and package-manifest tests
npm pack --dry-run --ignore-scripts    # inspect the actual publish file list
```

No dependency installation is needed. The component test drives the real React element tree with a small hook harness; it is not a browser screenshot or visual regression suite. See [CONTRIBUTING.md](CONTRIBUTING.md) for the test map and local install workflow.

## Contributing and security

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. For security reports, follow [SECURITY.md](SECURITY.md) and do not open a public issue.

## License

[MIT](LICENSE) © 2026 heneyin. Contributions are accepted under the same license.
