# Claude Code Extensions

Claude Code adapter for the shared workflow. The procedures come from `canonical/`, the same source as the OpenCode and Codex packages. `npm run generate` writes the native files to `generated/current/claude/`. See the [root README](../README.md) for generation and golden tests.

## What This Provides

Subagents (`~/.claude/agents/`):

| Agent | Model | Effort | Purpose |
|---|---|---|---|
| `developer` | `claude-sonnet-5-6` | `high` | Product code |
| `oracle` | `claude-fable-5-2` | `high` | Second opinion |
| `fable-reviewer` | `claude-fable-5-2` | `high` | Correctness review for `/cross-review`, in parallel with a GPT-6.3 Astra reviewer |

Commands (`~/.claude/commands/`). They run in the main session. Only the user can start them, except `/show-program-design`, `/delegate`, `/delegate-deepseek`, and `/cross-review`, which the main session can also start. See [Automatic Routing](#automatic-routing):

| Command | Purpose |
|---|---|
| `/show-program-design [notes]` | Show the approach, architecture, and key interfaces with `show-me`; design only |
| `/delegate [notes]` | Dispatch a Developer, review the diff in this session, direct corrections |
| `/delegate-deepseek [notes]` | Same as `/delegate`, but the Developer is DeepSeek V4.1 Flash 1214 (`variant` `high`) on OpenCode Go through T3 Code. See [Run /delegate-deepseek in T3 Code](#run-delegate-deepseek-in-t3-code) |
| `/council [question or notes]` | Ask `oracle` and `contrarian` in parallel with one neutral brief, then judge their views |
| `/cross-review [git-base-or-range] [notes]` | Review the current change for bugs with `fable-reviewer` and a GPT-6.3 Astra reviewer (`reasoningEffort` `xhigh`) in parallel, fix agreed findings, and re-check once with `fable-reviewer` alone; Astra runs through T3 Code. See [Run /cross-review in T3 Code](#run-cross-review-in-t3-code) |
| `/tour [pr-or-stack-or-range] [notes]` | Make a phone-readable HTML tour of a change for a design review and show it in the T3 Code thread. See [Review a design with /tour](#review-a-design-with-tour) |
| `/review-work [plan-path-or-directory] [git-range]` | Optional independent review by `oracle` |
| `/bro` | Restate the last reply in plain language |
| `/handoff [focus]` | Write repo-local handoff documents |

Contrarian (adversarial challenge to one decision) is not a subagent. It is a T3 Code child task on GPT-6.3 Astra with `reasoningEffort` `xhigh`. See [Run Contrarian in T3 Code](#run-contrarian-in-t3-code).

Rules (`~/.claude/rules/delivery.md`): the delivery workflow. Claude Code loads it at startup, so it needs no import line. See [Change The Workflow](#change-the-workflow).

Policy (`~/.claude/second-opinions.md`): the optional second-opinions policy for the main session. See [Second Opinions Without Asking](#second-opinions-without-asking).

Shared skills (`~/.claude/skills/`): `show-me` and `grill-me-architecture`. `grill-me-architecture` runs only when you ask for it.

Optional (`--with-librarian`): the independent `github-librarian` agent and `/github-librarian` command in this directory.

## Automatic Routing

When work needs a design, the main session starts `/show-program-design` itself. After you agree the work, it runs the delivery steps without more commands from you. It routes the build, and it starts `/delegate`, `/delegate-deepseek`, and `/cross-review` itself. The delivery rules say when. Merge, deploy, and one-way doors still need you.

The rules are for the main session only. Subagents load `~/.claude/rules/` too, so the first lines of the file tell an agent with a brief to ignore it. If your `~/.claude/CLAUDE.md` has its own routing rule, remove it, so that the two do not differ.

OpenCode and Codex stay manual.

`developer` cannot delegate again. Its `disallowedTools` blocks `Agent`, `Workflow`, and the T3 Code tools that start child tasks or threads. The DeepSeek Developer has the same rule in its role text, and the `second-opinions` OpenCode plugin blocks its tools when the brief has the `[delegated-developer]` line. Without the plugin, only the role text applies. See the [plugin README](../opencode/plugins/second-opinions/README.md#delegated-sessions).

## Change The Workflow

The delivery workflow is one file: [`canonical/workflow/delivery.md`](../canonical/workflow/delivery.md). From this checkout:

1. Edit `canonical/workflow/delivery.md`.
2. Run `npm run snapshots:update`, and read `git diff -- tests/golden`.
3. Run `npm test`.
4. Run `npm run generate`. This changes the installed files at once.
5. Restart Claude Code.

The first install, and each new or renamed file, also needs `./claude/link-global.sh` to create the link.

## Second Opinions Without Asking

`/council` runs only when you invoke it. To let the main session consult `oracle` or `contrarian` on its own, append the Claude Code policy to the main session's system prompt:

```text
--append-system-prompt-file ~/.claude/second-opinions.md
```

The policy is the one in the OpenCode second-opinions plugin, plus the steps to start Contrarian in T3 Code. If your launch arguments point to `opencode/plugins/second-opinions/policy.md`, change them to this file. The old policy tells the session to start a `contrarian` subagent, which no longer exists. If your launcher does not expand `~`, use the absolute path.

In T3 Code, put this in Providers -> Claude -> Launch arguments. For the CLI, add it to a shell alias. Claude Code applies an appended system prompt to the main session only, so subagents do not see the policy and do not start delegating. A `CLAUDE.md` rule reaches every subagent, so mark it as main session only and keep it short: list the moments, and point to this file for the steps. Start a new session after changing the policy.

## Non-Goals

- No orchestrator agent, tickets, required plan file, or decomposition stage. The commands are the same as for OpenCode and Codex; the delivery rules that run them without you are Claude Code only.
- No plugins, hooks, settings edits, or hidden state. The helper only links named files.
- No tool lists or permission rules, except that `developer` cannot start other agents. Every subagent gets all other tools, including skills and MCP tools. Prompts set the boundaries: Developers make task-owned local commits when authorized and never push or rewrite history; Oracle, Contrarian, and the review agents do not change your work and may use a scratch worktree for experiments.

## Install

Requires Node.js 22 or newer. Run from this checkout:

```bash
npm ci
./claude/link-global.sh --dry-run
./claude/link-global.sh
```

The helper regenerates all payloads, then links the files above into `~/.claude` (override with `CLAUDE_CONFIG_DIR`). It links only its own file into `~/.claude/rules/` and keeps your other rules. Add `--with-librarian` for the optional Librarian. Regular-file conflicts need `--force`. Directories and foreign links are never replaced.

Restart Claude Code after installation and after each rerun. Rerun the helper after you pull updates or edit `canonical/`, `templates/`, or `scripts/manifest.mjs`.

## Run /cross-review in T3 Code

`/cross-review` runs two reviewers from different vendors in parallel. `fable-reviewer` is a Claude Code subagent. Astra Reviewer is a T3 Code child task: the main session starts it with T3 Code's `delegate_task` tool, so it needs T3 Code:

- Provider: the T3 Code provider that lists `gpt-6.3-astra`, such as Codex. Enable it and log in to it in T3 Code.
- Options: `reasoningEffort` `xhigh`.
- Checkout: the shared checkout, so the reviewer reads uncommitted and untracked files. Do not edit those files while the review runs.
- Brief: the command sends the correctness reviewer role with the brief, because the child has no installed agent.

Astra runs in round 1 only. Round 2 resumes `fable-reviewer` alone, with the open findings of both reviewers. If `fable-reviewer` did not reply in round 1, there is no round 2, and the command reports the fixes as not re-checked. The main session runs one Astra child task at a time, because parallel tasks can use up the provider's usage limit before any of them replies. If T3 Code or the Astra model is not available, the command reports it and continues with `fable-reviewer` alone. It does not substitute another model.

## Run /delegate-deepseek in T3 Code

`/delegate-deepseek` follows the `/delegate` procedure. The Developer is a T3 Code child task, not the `developer` subagent: the main session starts it with T3 Code's `delegate_task` tool, so it needs T3 Code:

- Provider: the T3 Code OpenCode provider that lists `opencode-go/deepseek-v4.1-flash`. Log in to OpenCode Go in OpenCode, and enable the provider in T3 Code.
- Options: `variant` `high`.
- Checkout: the shared checkout, so the Developer edits your working tree. Do not edit the same files while it runs.
- Brief: the command sends the Developer role with the brief, because the child has no installed agent.
- Corrections: the main session sends findings to the same child thread with `t3_thread_send`. If that thread is not available, it starts a new child task with the role, the brief, and the open findings.

If T3 Code or the DeepSeek model is not available, the command reports it and stops when you typed it; use `/delegate` instead. When the main session chose the route itself, it says so and uses `/delegate`.

## Review A Design With /tour

`/tour` makes one HTML page that tours a change, and shows it in the T3 Code thread. The T3 Code mobile app shows it too, in light and dark mode. It runs only when you type it. Use it to review the design, not the whole diff. Run it in the thread that made the change, so the page can use the agreed design and the decisions from the conversation.

The scope is a pull request, a whole stack (one tour of the combined diff), or a commit range. With no argument, the scope is the work of the current branch since its merge base with the default branch, with or without a pull request.

The page has, in this order:

1. A TL;DR with one "Before" and one "Now" sentence, and links to the parts that need your attention.
2. The differences from the agreed design, and the choices that nobody discussed with you.
3. A Mermaid chart, only when the change adds parts or changes how they connect.
4. One section for each core part: the shortened diff, with the decisions next to it. Each decision shows its source: conversation, PR, commit, record, or comment. A choice that no source states is marked "Implicit".
5. The tests that the change adds, changes, or removes.
6. The plumbing, in groups, each with what checked it: a test, cross-review, or nothing.

The page shows at most about 150 changed lines. Saved data, stored formats, migrations, purchases, entitlements, deletion, concurrency, security, and public API that shipped clients use are always shown. The page loads Mermaid from jsDelivr, so a chart needs network access. The command does not change the repository or a pull request. It writes the page to `${TMPDIR:-/tmp}/tour/`.

`/tour` uses T3 Code's `html_preview` and `html_render`. Outside T3 Code, it writes the page and gives its path. When you ask to annotate the page, it opens it with `plannotator annotate`. It does not publish a Claude Artifact, because Artifacts need a claude.ai login, and the CLIProxyAPI setup signs in with `ANTHROPIC_AUTH_TOKEN`.

## Run Contrarian In T3 Code

`/council`, `/delegate`, `/delegate-deepseek`, `/show-program-design`, and the second-opinions policy start Contrarian with T3 Code's `delegate_task` tool. It needs T3 Code:

- Provider: the T3 Code provider that lists `gpt-6.3-astra`, such as Codex. Enable it and log in to it in T3 Code.
- Options: `reasoningEffort` `xhigh`.
- Checkout: the shared checkout, so Contrarian reads uncommitted files.
- Brief: the caller sends the Contrarian role with the brief, because the child has no installed agent. A follow-up starts a new child task.

If T3 Code or the Astra model is not available, the caller reports it and continues without Contrarian. It does not substitute another model.

The helper removes the old `~/.claude/agents/contrarian.md` link when it points into this checkout.

## Model And Effort Defaults

Model IDs live in `scripts/manifest.mjs`. Claude Code sends the `model` value to the API unchanged. Both `/cross-review` and Contrarian use Astra with `reasoningEffort` set to `xhigh`. The `/delegate-deepseek` entry keeps its DeepSeek model and `variant`.

- Claude agents use Claude Code's `effort` field.
- Run the main session on Opus. Fable runs only in short `oracle` and `fable-reviewer` bursts.

To change a model, edit the manifest entry, rerun the helper, and review the golden diff (`npm run snapshots:update`). Installed agents are symlinks, so do not edit them in place.

## Execution Notes

- Subagents do not see the parent conversation. The command passes a short brief with the outcome, constraints, paths, and expected proof.
- `/delegate` resumes the same Developer for corrections when the session supports follow-up messages to an agent. Otherwise it starts a fresh Developer with the current diff and open findings.
- Developers, Oracle, Contrarian, and the review agents do not start subagents.
- Plan mode stays authoritative. `/delegate` asks you to leave plan mode first.

## Migrating From The Ticket Workflow

The `/architect`, `/plan-feature`, `/decompose`, and `/start-work` commands and the `repo-scout` agent are retired. So are `/sol-review` and its `sol-reviewer` and `astra-reviewer` agents; use `/cross-review`. The helper removes links to them only when the links point into this checkout. It reports other entries and leaves them in place. The old package was installed by copying, so inspect and remove these copies manually:

```text
~/.claude/commands/{architect,plan-feature,decompose,start-work}.md
~/.claude/agents/repo-scout.md
```

Old copies of `developer.md`, `oracle.md`, or `handoff.md` are regular-file conflicts. Back them up, then rerun the helper with `--force`, or move them away first. The helper reports an old `contrarian.md` copy and leaves it in place; remove it manually.

## Uninstall

Remove the named links in `~/.claude/agents/`, `~/.claude/commands/`, and `~/.claude/skills/` that point into this checkout. Also remove `~/.claude/rules/delivery.md` and `~/.claude/second-opinions.md` if they point into it. Remove the `--append-system-prompt-file` argument if you added it. Keep unrelated files.
