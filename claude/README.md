# Claude Code Extensions

Claude Code adapter for the shared workflow. The procedures come from `canonical/`, the same source as the OpenCode and Codex packages. `npm run generate` writes the native files to `generated/current/claude/`. See the [root README](../README.md) for generation and golden tests.

## What This Provides

Subagents (`~/.claude/agents/`):

| Agent | Model | Effort | Purpose |
|---|---|---|---|
| `developer` | `claude-sonnet-5-5` | `high` | Product code |
| `oracle` | `claude-fable-5-2` | `high` | Second opinion |
| `sol-reviewer` | `gpt-6.2-sol(high)` | suffix | Correctness review for `/sol-review` |
| `astra-reviewer` | `gpt-6.2-astra(high)` | suffix | Same correctness review on Astra, in parallel with `sol-reviewer` |
| `fable-reviewer` | `claude-fable-5-2` | `high` | Correctness review for `/cross-review`, in parallel with a Gemini 4 Neon reviewer |

Commands (`~/.claude/commands/`). They run in the main session:

| Command | Purpose |
|---|---|
| `/show-program-design [notes]` | Show the approach, architecture, and key interfaces with `show-me`; design only |
| `/delegate [notes]` | Dispatch a Developer, review the diff in this session, direct corrections |
| `/council [question or notes]` | Ask `oracle` and `contrarian` in parallel with one neutral brief, then judge their views |
| `/sol-review [git-base-or-range] [notes]` | Ask `sol-reviewer` and `astra-reviewer` in parallel to find bugs in the current change, fix agreed findings, and re-check once |
| `/cross-review [git-base-or-range] [notes]` | Same review loop with `fable-reviewer` and a Gemini 4 Neon reviewer (`thought_level` `high`) in parallel; Neon runs through T3 Code. See [Run /cross-review in T3 Code](#run-cross-review-in-t3-code) |
| `/pr-tour [pr-number-or-url] [notes]` | Make a phone-readable HTML tour of a pull request and show it in the T3 Code thread. See [Read a pull request with /pr-tour](#read-a-pull-request-with-pr-tour) |
| `/review-work [plan-path-or-directory] [git-range]` | Optional independent review by `oracle` |
| `/bro` | Restate the last reply in plain language |
| `/handoff [focus]` | Write repo-local handoff documents |

Contrarian (adversarial challenge to one decision) is not a subagent. It is a T3 Code child task on Gemini 4 Neon with `thought_level` `xhigh`. See [Run Contrarian in T3 Code](#run-contrarian-in-t3-code).

Policy (`~/.claude/second-opinions.md`): the optional second-opinions policy for the main session. See [Second Opinions Without Asking](#second-opinions-without-asking).

Shared skills (`~/.claude/skills/`): `show-me` and `grill-me-architecture`. `grill-me-architecture` runs only when you ask for it.

Optional (`--with-librarian`): the independent `github-librarian` agent and `/github-librarian` command in this directory.

## Second Opinions Without Asking

`/council` runs only when you invoke it. To let the main session consult `oracle` or `contrarian` on its own, append the Claude Code policy to the main session's system prompt:

```text
--append-system-prompt-file ~/.claude/second-opinions.md
```

The policy is the one in the OpenCode second-opinions plugin, plus the steps to start Contrarian in T3 Code. If your launch arguments point to `opencode/plugins/second-opinions/policy.md`, change them to this file. The old policy tells the session to start a `contrarian` subagent, which no longer exists. If your launcher does not expand `~`, use the absolute path.

In T3 Code, put this in Providers -> Claude -> Launch arguments. For the CLI, add it to a shell alias. Claude Code applies an appended system prompt to the main session only, so subagents do not see the policy and do not start delegating. A `CLAUDE.md` rule would reach every subagent. Start a new session after changing the policy.

## Non-Goals

- No orchestrator agent, tickets, required plan file, decomposition stage, or approval gate. The workflow is the same as for OpenCode and Codex.
- No plugins, hooks, settings edits, or hidden state. The helper only links named files.
- No tool lists or permission rules. Every subagent gets all tools, including skills and MCP tools. Prompts set the boundaries: Developers make task-owned local commits when authorized and never push or rewrite history; Oracle, Contrarian, and the review agents do not change your work and may use a scratch worktree for experiments.

## Install

Requires Node.js 22 or newer. Run from this checkout:

```bash
npm ci
./claude/link-global.sh --dry-run
./claude/link-global.sh
```

The helper regenerates all payloads, then links the files above into `~/.claude` (override with `CLAUDE_CONFIG_DIR`). Add `--with-librarian` for the optional Librarian. Regular-file conflicts need `--force`. Directories and foreign links are never replaced.

Restart Claude Code after installation and after each rerun. Rerun the helper after you pull updates or edit `canonical/`, `templates/`, or `scripts/manifest.mjs`.

## Run Through CLIProxyAPI

`sol-reviewer` and `astra-reviewer` use GPT models. Claude Code reaches them only through [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI). `ANTHROPIC_BASE_URL` applies to the whole process, so the main session also goes through the proxy.

1. Log in to Claude and Codex in CLIProxyAPI. Check that `GET /v1/models` lists `claude-opus-5-5`, `claude-fable-5-2`, `claude-sonnet-5-5`, `gpt-6.1-sol`, `gpt-6.2-astra`, and `gpt-6.2-sol`.
2. Start Claude Code with the proxy address and a proxy client key from `access.api-keys`. This is not an upstream provider key:

   ```bash
   ANTHROPIC_BASE_URL=http://127.0.0.1:8317 \
   ANTHROPIC_AUTH_TOKEN=<proxy-client-key> \
   claude --model claude-opus-5-5
   ```

   A shell alias keeps this out of `settings.json`.

Known effects:

- Claude Code disables claude.ai connectors while an auth token is set.
- Claude Code warns that it does not recognize the GPT model IDs and assumes a 200k context window. Through Codex OAuth the real windows are larger (272k for Astra, 500k for Sol), so the assumption is safe and you need not configure anything.
- If the proxy's Claude login expires, every Claude model, including the main session, returns `503 auth_unavailable`. Log in again in CLIProxyAPI.

Without the proxy, `developer`, `oracle`, and `fable-reviewer` still work and the GPT agents fail to dispatch. `/delegate` reports the failure and does not substitute another role.

## Run /cross-review in T3 Code

`/cross-review` runs two reviewers from different vendors in parallel. `fable-reviewer` is a Claude Code subagent. Neon Reviewer is a T3 Code child task: the main session starts it with T3 Code's `delegate_task` tool, so it needs T3 Code but not CLIProxyAPI:

- Provider: the T3 Code provider that lists `gemini-4-neon`, such as Antigravity. Enable it and log in to it in T3 Code.
- Options: `thought_level` `high`.
- Checkout: the shared checkout, so the reviewer reads uncommitted and untracked files. Do not edit those files while the review runs.
- Brief: the command sends the correctness reviewer role with the brief, because the child has no installed agent.

Round 2 resumes `fable-reviewer` and starts a new Neon child task with the open findings. If T3 Code or the Neon model is not available, the command reports it and continues with `fable-reviewer` alone. It does not substitute another model.

## Read A Pull Request With /pr-tour

`/pr-tour` makes one HTML page that tours a pull request, and shows it in the T3 Code thread. The T3 Code mobile app shows it too. Run it in the thread that made the pull request, so the page can use the decisions from the conversation.

The page has, in this order:

1. A TL;DR with one "Before" and one "Now" sentence, and links to the parts that need your attention.
2. A Mermaid chart, only when the pull request adds parts or changes how they connect.
3. One section for each core part: the shortened diff, with the decisions next to it. Each decision shows its source: conversation, PR, commit, record, or comment. A choice that no source states is marked "Implicit".
4. The tests that the pull request adds, changes, or removes.
5. A closed list of the plumbing that the page does not show.

The shown lines are at most 20% of the changed lines. The page loads Mermaid from jsDelivr, so a chart needs network access. The command does not change the repository or the pull request. It writes the page to `${TMPDIR:-/tmp}/pr-tour/`.

`/pr-tour` uses T3 Code's `html_preview` and `html_render`. Outside T3 Code, it writes the page and gives its path. It does not publish a Claude Artifact, because Artifacts need a claude.ai login, and the CLIProxyAPI setup signs in with `ANTHROPIC_AUTH_TOKEN`.

## Run Contrarian In T3 Code

`/council`, `/delegate`, `/show-program-design`, and the second-opinions policy start Contrarian with T3 Code's `delegate_task` tool. It needs T3 Code, not CLIProxyAPI:

- Provider: the T3 Code provider that lists `gemini-4-neon`, such as Antigravity. Enable it and log in to it in T3 Code.
- Options: `thought_level` `xhigh`.
- Checkout: the shared checkout, so Contrarian reads uncommitted files.
- Brief: the caller sends the Contrarian role with the brief, because the child has no installed agent. A follow-up starts a new child task.

If T3 Code or the Neon model is not available, the caller reports it and continues without Contrarian. It does not substitute another model.

Use Gemini only through the Antigravity runtime, as T3 Code does. Do not route it through CLIProxyAPI. The [Antigravity terms](https://antigravity.google/terms/) forbid the use of Antigravity OAuth tokens in third-party software and the use of the harness as a raw model proxy. They allow calls to it as a subagent from another harness.

The helper removes the old `~/.claude/agents/contrarian.md` link when it points into this checkout.

## Model And Effort Defaults

Model IDs live in `scripts/manifest.mjs`. Claude Code sends the `model` value to the API unchanged. The `/cross-review` entry and the `contrarian` constant keep their Neon model and `thought_level` in the same file.

- Claude agents use Claude Code's `effort` field.
- GPT agents put the effort in a `(level)` suffix. CLIProxyAPI reads the suffix, and it overrides any effort in the request body. The agents therefore omit `effort`.
- Run the main session on Opus. Fable runs only in short `oracle` and `fable-reviewer` bursts.

To change a model, edit the manifest entry, rerun the helper, and review the golden diff (`npm run snapshots:update`). Installed agents are symlinks, so do not edit them in place.

## Execution Notes

- Subagents do not see the parent conversation. The command passes a short brief with the outcome, constraints, paths, and expected proof.
- `/delegate` resumes the same Developer for corrections when the session supports follow-up messages to an agent. Otherwise it starts a fresh Developer with the current diff and open findings.
- Developers may use the built-in `Explore` subagent for discovery. Oracle, Contrarian, and the review agents do not start subagents.
- Plan mode stays authoritative. `/delegate` asks you to leave plan mode first.

## Migrating From The Ticket Workflow

The `/architect`, `/plan-feature`, `/decompose`, and `/start-work` commands and the `repo-scout` agent are retired. The helper removes links to them only when the links point into this checkout. It reports other entries and leaves them in place. The old package was installed by copying, so inspect and remove these copies manually:

```text
~/.claude/commands/{architect,plan-feature,decompose,start-work}.md
~/.claude/agents/repo-scout.md
```

Old copies of `developer.md`, `oracle.md`, or `handoff.md` are regular-file conflicts. Back them up, then rerun the helper with `--force`, or move them away first. The helper reports an old `contrarian.md` copy and leaves it in place; remove it manually.

## Uninstall

Remove the named links in `~/.claude/agents/`, `~/.claude/commands/`, and `~/.claude/skills/`, and `~/.claude/second-opinions.md`, that point into this checkout. Remove the `--append-system-prompt-file` argument if you added it. Keep unrelated files.
