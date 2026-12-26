# Security policy

## Reporting a vulnerability

Please do not open a public issue for a suspected vulnerability. Use GitHub's private vulnerability reporting for this repository:

<https://github.com/heneyin/dsh-todolist/security/advisories/new>

Include the affected version or commit, your DSH version and platform, minimal reproduction steps, the impact you believe is possible, and any mitigation you have identified. Use synthetic tasks and data in the report; do not include real credentials, private session content, or personal file paths.

This is a volunteer-maintained project. Reports are reviewed on a best-effort basis, and no specific response or fix deadline is promised. Please allow time for a fix and a coordinated disclosure before publishing details.

## Supported versions

Security fixes are provided for the latest released version on the default branch. The current release line is `1.x`. Older commits and forks do not receive backports.

## Scope

The plugin is a browser-side DSH extension with a minimal Host row. It has no server, credentials, telemetry, or independent network requests. Its security-relevant properties are:

- a task is delivered only after an explicit send action and only to the selected target session;
- the client refuses to send while the target session is reported as running;
- queued text and images are treated as untrusted user content when rendered;
- the plugin does not read other DSH storage or expose queued data outside its own browser-origin storage and the chosen session.

Reports that are in scope include, for example:

- delivering a task to the wrong session, without an explicit send action, or while the busy-session guard is active;
- script execution or unsafe content handling caused by queued text, image metadata, or locale content;
- exfiltration of queued data through an unintended network request or remote resource load;
- a published-package integrity issue such as an unexpected install script, dependency, or file in the npm tarball.

The following are outside this repository's scope:

- vulnerabilities in DeepSeek Harness itself, DSH's Desktop/Web host, or its model providers; report those to their maintainers;
- disclosure of queued data to someone who can already access the same browser profile, origin storage, or operating-system account, since this browser-local store is not encrypted;
- content that a user intentionally sends to a session or model, or the model's subsequent behavior, which is governed by DSH's permissions and approval policy;
- social engineering, phishing, and denial of service that require control of the user's browser, operating system, or the DSH process.

## Data-handling notes

Queued tasks are plaintext browser-local data under `dsh.todo-queue.v1` and `dsh.todo-queue.hidden.v1`; they can include up to four Base64-encoded JPEG images per task. They are not synced across devices. Once a task is sent, it becomes a normal user message in the target DSH session and is handled under that session's permissions, approvals, model routing, and retention settings. See the data section of [README.md](README.md#数据与隐私) or [README.en.md](README.en.md#data-and-privacy) for operational details.
