# Contributing to dsh-plugin-todo-queue

Thanks for helping improve the task queue plugin. Bug reports, focused pull requests, translation fixes, and documentation improvements are welcome. By contributing, you agree that your contribution is released under the repository's [MIT License](LICENSE).

Please report security issues privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## Project constraints

- **No runtime dependencies or build step.** `index.js` is the small Host half and `client.js` is the browser artifact loaded directly through `window.__ModuleLoader__.load`. Both ship as source. Keep the published `files` whitelist in `package.json` complete if you add a runtime resource.
- **One package identity.** The `name` in `package.json`, the module-loader `id` in `client.js`, `TAB_ID`, and the package name in `cordis.patch.yml` must stay in sync. `test/package.mjs` and `test/smoke.mjs` guard this.
- **Stable browser data.** The `localStorage` keys `dsh.todo-queue.v1` and `dsh.todo-queue.hidden.v1` are part of the existing data contract. Do not rename them or change stored shapes without a read-compatible migration and a regression test.
- **Both locales.** User-visible text belongs in the dictionaries in `client.js` and must be added to both `zh` and `en`. The smoke test checks that the key sets match. Plugin-manager metadata lives in `locale/zh.json` and `locale/en.json`.
- **Explicit delivery.** The plugin must contact `ctx.remote.session.prompt` only from an explicit user send action and only for an idle target session. Do not add automatic sending, background retries, telemetry, remote script loading, or unrelated network requests without discussing the design first.
- **No private environment data.** Do not commit personal absolute paths, profile files, tokens, real session data, generated tarballs, or `node_modules`.

## Development setup

Requirements:

- Node.js `>=22.19.0` (CI covers `22.19.0` and `24`).
- DeepSeek Harness `0.4.0-rc.1` is the current manual-verification baseline. Do not add an `engines.dsh` gate unless a core API dependency makes it unavoidable; fix upgrades from concrete errors.

Clone the repository and run the checks; there is nothing to install:

```powershell
git clone https://github.com/heneyin/dsh-todolist.git
Set-Location dsh-todolist
npm run check
npm test
npm pack --dry-run --ignore-scripts
```

To try a checkout in DSH, use the Plugins page's **Add plugin** action with the absolute path of the repository root, or link it with the CLI (replace `web` with your profile name):

```powershell
dsh plugin --profile web add link:D:/path/to/dsh-todolist
```

The repository root is the plugin package. After changing `client.js`, reload the DSH page to load the updated browser module; if your DSH build exposes live plugin reload, re-enabling the plugin may be enough. Changes to package metadata or the Host half may need a DSH restart.

## Tests

| Command | What it covers |
| --- | --- |
| `node test/smoke.mjs` | Loads `client.js` in a VM, checks the module id against `package.json`, required services, locale dictionaries, style invariants, and the three slot registrations |
| `node test/component.mjs` | Drives the real React element tree with a small hook harness: empty state, grouping, current/busy badges, click-to-open, action tray, edit and rollback, priority, move picker, target picker, composer, inline add, busy refusal, and successful send |
| `node test/package.mjs` | Release manifest: public package name, MIT license, repository metadata, absence of a DSH version gate, exports/files, locale metadata, icon budget, and Host export |

`node test/component.mjs` is not a real-browser screenshot, layout, drag-and-drop, or visual regression test. When changing behavior that depends on real DOM events, clipboard/paste, image decoding, or DSH chrome, also perform a manual check in DSH.

Manual verification checklist for changes:

1. Add a task from the bottom composer and inline from a session group; assign a priority and attach an image.
2. Confirm the target picker searches sessions/workspaces and excludes archived and subagent sessions.
3. Send to a running session: an inline warning appears and no message is delivered. When that session becomes idle, the warning clears.
4. Send to an idle session: the row is marked done and the target session opens.
5. Reload the page: the queue, hidden sessions, and images are still present.

## Pull requests

- Keep each pull request focused; describe the user-visible problem and the chosen fix.
- Add a regression test for behavior changes and update the READMEs or this guide when commands, compatibility, privacy behavior, or package metadata change.
- State which DSH and Node.js versions you tested and whether you performed the manual DSH check.
- Run `npm run check`, `npm test`, and `npm pack --dry-run --ignore-scripts` before submitting.

## Releasing (maintainers)

1. Update `version` in `package.json`, confirm the regression suite passes on the current DSH baseline and no avoidable `engines.dsh` gate has been added, and update compatibility notes in both READMEs.
2. Run `npm run check`, `npm test`, and `npm pack --dry-run --ignore-scripts`; inspect the listed files and make sure only runtime files, metadata, and the listed documentation/license files are included.
3. Publish from a clean checkout with an npm account that owns the package name: `npm publish`. The package is unscoped and public, and `prepack` re-runs the tests.
4. Tag the release (`vX.Y.Z`) on GitHub and summarize user-visible changes. Never publish from a dirty working tree.
