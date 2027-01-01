# Memroot plugins

**[memroot.dev](https://memroot.dev)** · [Console](https://console.memroot.dev) · [npm](https://www.npmjs.com/package/memroot)

Persistent engineering memory for Claude Code, Codex, Grok and Antigravity CLI. Keep project decisions, conventions, root causes and lessons available across coding sessions and agents.

This is Memroot's official **plugin distribution repository**. It contains the built plugins from the published `memroot` npm package (Claude Code, Codex, Grok and Antigravity CLI), three native marketplace catalogs for Claude Code, Codex and Grok, and the tooling that verifies and publishes them. The application source is maintained separately.

## Quick start

Install Node.js 22 or later, Git, and your preferred agent CLI on macOS or Linux, then run:

```sh
npx memroot@latest setup
```

Setup detects your agents, previews the installation, registers this remote marketplace and connects the Memroot MCP server. It also migrates an existing Memroot-managed local marketplace after checking for conflicts. Authorize the connection and restart your agent:

| Agent | Finish connecting |
| --- | --- |
| Claude Code | Run `/mcp` and authorize `memroot`. |
| Codex | Complete the browser sign-in during setup, then review and trust the Memroot hooks in `/hooks`. |
| Grok | Run `/mcps`, select `memroot`, and press `i` to authorize. |
| Antigravity CLI | Run `npx memroot@latest agy login` in a terminal for its separate Memroot browser consent. Requires agy 1.4.12 or later. See [Antigravity CLI](#antigravity-cli). |

Full guides, with a test, what the plugin does and its limits in each agent: [Claude Code](https://memroot.dev/docs/claude-code), [Codex](https://memroot.dev/docs/codex), [Grok](https://memroot.dev/docs/grok) and [Antigravity CLI](https://memroot.dev/docs/antigravity).

> **Codex:** plugin support is a Codex feature and must be enabled. If `codex plugin list` fails or setup cannot find the plugin manager, run `codex features enable plugins` and restart Codex, then re-run `npx memroot@latest setup`.

For a preview or a specific agent:

```sh
npx memroot@latest setup --agent claude --dry-run
npx memroot@latest setup --agent codex --agent grok
```

An existing disabled plugin or explicit update opt-out stays disabled. A conflicting marketplace or MCP registration needs to be resolved before setup can continue.

## Antigravity CLI

Install Antigravity CLI 1.4.12 or later and Node.js 22 or later on macOS or Linux. Setup installs the verified npm-bundled plugin (`plugins/agy`) with Antigravity's native plugin manager, not from a marketplace catalog. Then authorize the separate Memroot connection in a terminal:

```sh
npx memroot@latest setup --agent agy --yes
npx memroot@latest agy login
```

Restart Antigravity after signing in. The Memroot rules ship in the plugin (`rules/AGENTS.md`); setup and update remove the block earlier versions wrote into `~/.gemini/config/GEMINI.md`. Antigravity uses the project of the folders a session reports: a folder binding, else the computer-wide project. Project-bound calls are refused when those folders use different projects, a binding there is stale, or the binding data is unreadable. Some child contexts omit plugin hooks, and shell-failure reminders depend on errors reported by Antigravity. Session capture and memory import are unavailable for Antigravity.

Antigravity and its logo are trademarks of Google LLC.

## What the plugin adds

- **Recall:** guidance to retrieve relevant project memory before substantive work.
- **Automatic saves:** the agent saves durable lessons to Memroot and tells you in one line (shown as "Agent save"). Memories are archived, not hard-deleted.
- **Status:** a skill for inspecting the connection and capture state.
- **Session capture:** on by default after a disclosure at setup or update; hooks for session ends and compaction, with a bundled local worker. Unavailable for Antigravity.

The plugin and the MCP connection serve different purposes: installing a plugin alone does not authorize access to your memories. After connecting, ask your agent to check Memroot `connection_status`, save a small test memory, and retrieve it in a fresh session.

## Opt-in: Memroot impact for Claude Code

`memroot-impact` is a second, optional Claude Code plugin: a side pane opened by `/memroot-impact` and, in the terminal, a one-line counter (`Memroot: 3 checks · 7 recalled · 1 saved`) showing what Memroot did in the current session. It only counts this session's calls to Memroot's own MCP server, uploads nothing, and makes no file, network or process access. Setup and update never install it. After setup, in Claude Code:

```text
/plugin install memroot-impact@memroot
/reload-plugins
```

It needs Claude Code with mods (2.1.287 or later) and does not run under `--safe-mode`, `--bare`, `disableAllHooks` or policies that allow only managed mods. See the [plugin README](plugins/memroot-impact/README.md).

## Native installation

Use `setup` above for the complete plugin and MCP configuration. If you already manage MCP connections yourself, these commands install just the plugin.

### Claude Code

```sh
claude plugin marketplace add https://github.com/memroot/plugins.git --scope user
claude plugin install memroot@memroot --scope user
```

### Codex

```sh
codex plugin marketplace add https://github.com/memroot/plugins.git --json
codex plugin add memroot@memroot --json
```

Review Memroot's hooks in `/hooks`. New or changed hooks may need fresh trust after an update.

### Grok

```sh
grok plugin marketplace add https://github.com/memroot/plugins.git
grok plugin install memroot@memroot/plugins --trust
```

`--trust` authorizes the plugin to run its hooks. Review the plugin before installing it.

## Updates

Claude Code, Codex and Grok fetch from this Git repository instead of a version-specific local npm directory. Running `npx memroot@latest setup` migrates older local installations. Use the native update commands below to refresh an existing remote installation immediately.

- **Claude Code:** its native marketplace supports automatic updates. Setup enables them for Memroot unless you explicitly disabled them; for a manual installation, check the marketplace's auto-update setting in `/plugin`.
- **Codex:** its native plugin manager refreshes Git marketplaces and installed plugins. Hook trust is separate; review new or changed hooks in `/hooks`.
- **Grok:** checks for plugin updates when a session starts, unless you disabled `plugin_auto_update` or your administrator pinned a version. Setup preserves that choice.
- **Antigravity CLI:** `npx memroot@latest update --agent agy` reinstalls and verifies the npm version's bundle.

To refresh immediately with the native CLIs:

```sh
claude plugin update memroot@memroot --scope user
codex plugin marketplace upgrade memroot --json
grok plugin update memroot
```

The agent application's own update setting and its plugin update settings are separate. Updates do not override a disabled plugin or grant MCP authorization. Restart the agent when its plugin manager asks you to.

## Session capture

Setup and update show a disclosure and turn capture on by default. To opt out, or to inspect or re-enable it:

```sh
npx memroot@latest capture on
npx memroot@latest capture status
npx memroot@latest capture off
```

Session capture and memory import are unavailable for Antigravity. Capture runs after session ends and after a session is compacted. A local worker redacts the transcript, runs your agent CLI without tools to extract typed memories, and uploads those memories with limited evidence. Raw transcripts are not uploaded. Extraction uses your agent quota and sends the redacted excerpt to that agent's model provider. See the [npm README](https://www.npmjs.com/package/memroot) for the full disclosure, limits and verification status, and the [privacy notice](https://memroot.dev/privacy).

## Release integrity and repository layout

| Path | Purpose |
| --- | --- |
| `.claude-plugin/marketplace.json` | Claude Code catalog pointing to `plugins/claude` and the opt-in `plugins/memroot-impact` |
| `.agents/plugins/marketplace.json` | Codex catalog pointing to `plugins/codex` |
| `.grok-plugin/marketplace.json` | Grok catalog pointing to `plugins/grok` |
| `plugins/` | Built plugin scripts, skills, manifests, licenses and notices; `memroot-impact` ships its hooks module unbuilt |
| `plugins/agy` | Antigravity CLI plugin, exported from the npm package; installed from the verified npm bundle by `memroot setup`, not by a marketplace catalog |
| `release.json` | Published npm version, package SHA-512 integrity, and exported file hashes |
| `tooling/export-marketplace.mjs` | Bounded npm verification and export tooling |

Each reviewed npm release reaches this repository automatically: **Sync verified npm plugins** runs every 10 minutes, reads the npm `latest` version and its SHA-512 integrity, and publishes it when it is new. Maintainers can also run it by hand with an exact version and integrity. The workflow verifies the public package before updating the exported plugins and the three catalogs in one commit. It rejects mismatched versions, changed integrity, downgrades, links and unexpected plugin files. It never builds or checks out the application source, and it never executes package scripts. Repeating the same release is safe.

Do not edit generated plugin files here; fixes must be published in the npm package first. Documentation and distribution-tooling changes are reviewed separately. Publishing a package does not itself confirm that every agent integration works end to end.

## Help and security

Run `npx memroot@latest doctor` for installation diagnostics and `npx memroot@latest status` for connection and capture state. Include your agent version and the version in `release.json` when reporting a problem. Do not include tokens, private transcripts or repository content.

- Help: [support@memroot.dev](mailto:support@memroot.dev)
- Private security reports: [security@memroot.dev](mailto:security@memroot.dev)
- Manage connections: [Memroot console](https://console.memroot.dev/integrations)
- [Terms](https://memroot.dev/terms) · [Privacy](https://memroot.dev/privacy)

## License

Proprietary, all rights reserved. You may install and run the plugins to use Memroot under the [LICENSE](LICENSE). Public availability does not make this open-source software. Each plugin includes its own `THIRD-PARTY-NOTICES.txt` with the licenses of its bundled open-source components.
