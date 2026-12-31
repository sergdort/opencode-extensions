# Contributor Guidance

This repo packages lightweight agent extensions for four harnesses — OpenCode (`opencode/`), Claude Code (`claude/`), Codex (`codex/`), and The Last Harness (`tlh/`) — as file-based Markdown prompts, agent definitions, instruction files, and example config snippets. `README.md` maps the packages. OpenCode, Codex, and Claude Code share canonical procedures and generate complete native files; package READMEs hold installation details.

## Project Shape

- Keep the project explicit and file-based. Packages remain independently copyable; `opencode/link-global.sh`, `codex/link-global.sh`, `claude/link-global.sh`, and `tlh/link-global.sh` are opt-in helpers for global setups. OpenCode, Claude Code, and TLH use symlinks; Codex uses skill-directory symlinks and managed regular agent copies.
- Do not add plugins, installers, hidden config mutation, subprocess harnesses, automatic model routing, or runtime state machines unless the user explicitly chooses that direction. The user chose automatic routing for Claude Code only: the main session starts `/show-program-design` for work that needs a design. After agreement, it runs the delivery steps, routes the build to itself, `/delegate-deepseek`, or `/delegate`, and starts `/cross-review`. The rules live in `canonical/workflow/delivery.md`. Codex and OpenCode stay manual.
- Each package should be understandable and usable on its own after copying its files into the harness config directory (`~/.config/opencode/` / `.opencode/` for OpenCode; `~/.claude/` / `.claude/` for Claude Code; `~/.agents/skills` + `~/.codex/agents` / project `.agents/skills` + `.codex/agents` for Codex; `~/.the-last-harness/agent/prompts/` / project `.pi/prompts/` for The Last Harness).
- OpenCode, Codex, and Claude Code share `canonical/` procedure bodies. Native templates and `scripts/manifest.mjs` adapt commands, skill metadata, role names, models, permissions, and inputs. TLH and Librarian sources remain independent; do not migrate them as part of core unification.
- `tlh/` is deliberately not a fourth workflow tree. The Last Harness ships its own architect, ticket loop, and subagents; that package only adds optional steps on top and must stay additive.

## Current Packages

OpenCode packages live under `opencode/`:

- `opencode/link-global.sh`: opt-in global symlink helper for the core OpenCode setup.
- `opencode/commands/`: command documentation and the unchanged Librarian prompt. Core commands are generated into `generated/current/opencode/commands/`.
- `opencode/agents/architect/`: documentation and example config for the Developer subagent, Contrarian, and the `/show-program-design` and `/delegate` commands used from the normal `build` agent; local discovery uses OpenCode's built-in Explore agent. The directory keeps its historical name; there is no Architect primary agent.
- `opencode/agents/oracle/`: second-opinion subagent preset.
- `opencode/agents/librarian/`: GitHub research subagent preset and command.
- `opencode/plugins/second-opinions/`: optional V2 server plugin that appends an Oracle/Contrarian consultation policy to selected primary agents (default `build`) through the `context` hook. In a session that `/delegate-deepseek` started, it leaves the policy out and denies the tools that start agents, sessions, or threads. Outside generation; installed by a `plugins` config entry, not by the link helpers.

The Claude Code package lives under `claude/`:

- `claude/link-global.sh`: opt-in global symlink helper for the core Claude Code setup, with an explicit optional Librarian flag.
- `generated/current/claude/agents/` + `generated/current/claude/commands/`: Developer, Oracle, and Fable Reviewer subagents, and the shared workflow and utility commands.
- `generated/current/claude/rules/delivery.md`: the delivery workflow, generated from `canonical/workflow/delivery.md`. It links into `~/.claude/rules/`, and Claude Code loads it at startup.
- `generated/current/claude/second-opinions.md`: the optional main-session policy, generated from `templates/claude/second-opinions.md.njk`. Keep its trigger rules in sync with `opencode/plugins/second-opinions/policy.md`.
- `claude/agents/github-librarian.md` + `claude/commands/github-librarian.md`: optional GitHub research agent and command.
- `claude/README.md`: install, CLIProxyAPI launch, models, execution notes, and migration from the retired ticket workflow.

The Codex package lives under `codex/`:

- `codex/link-global.sh`: opt-in global setup helper for the core Codex setup, with an explicit optional Librarian flag.
- `generated/current/codex/skills/`: five manual-only workflow and utility skills.
- `generated/current/codex/agents/`: Developer, Oracle, and Contrarian profiles.
- `codex/optional/librarian/`: optional GitHub research skill and custom agent.
- `codex/README.md`: install, workflow, execution, permission limits, model defaults, and non-goals.

The Last Harness package lives under `tlh/`:

- `tlh/prompts/`: prompt templates installed into the isolated TLH profile as slash commands.
- `tlh/link-global.sh`: opt-in symlink helper for those prompt templates.
- `tlh/README.md`: what the package provides, non-goals, install, usage, and undo.

Shared skills live under `skills/`:

- `skills/show-me/`: the shared visual explanation skill used by `show-program-design`.
- `skills/grill-me-architecture/`: the standalone architecture grilling skill. Grilling is optional in the shared workflow. The core link helpers link these shared skills directly into `~/.agents/skills/` and `~/.claude/skills/`.

## Generated Core Conventions

- Keep each shared procedure in `canonical/`. Use standard Nunjucks includes and mapped native values; do not implement another template parser.
- Generate complete native files with `npm run generate`. Keep `generated/` and `node_modules/` ignored by Git. Commit source, pinned dependencies, and golden test fixtures, not installation output.
- Validate missing inputs, mappings, native syntax, and manual-only policy before publishing. Serialize Codex instructions with the TOML library and test the round trip.
- Publish a complete immutable release and atomically switch `generated/current`. Share one generation/link lock. Never silently repair or prune published releases.
- Link helpers preflight selected named destinations before publication. Preserve foreign links, directories, and unrelated files. Force applies only to regular-file conflicts. Retired links require exact ownership in this checkout.
- Every entry point regenerates all payloads. Harness selection limits installation edits. Codex agent copies refresh only when Codex is selected. Tell users to rerun after source updates, then restart OpenCode and Claude Code and reload Codex.
- Codex agent copies include source-path and content-hash comments. Update only unchanged copies owned by this checkout; require explicit force for edited or unmanaged regular files. Migrate owned agent symlinks to copies.
- Keep `skills/show-me/` and `skills/grill-me-architecture/` as the shared sources and link their directories directly. Keep optional packages outside generation.

## File Conventions — Shared Skills (`skills/`)

- Shared skills live in `skills/<skill>/SKILL.md` with valid skill frontmatter (`name`, `description`).
- Keep shared skill bodies harness-agnostic: no OpenCode-, Claude Code-, or Codex-specific workflow references.
- `skills/` holds the only canonical copy; do not mirror a shared skill into a harness tree or an external repository.

## File Conventions — OpenCode (`opencode/`)

- Package documentation and example config live under `opencode/agents/<package>/`. Core agent definitions are generated into `generated/current/opencode/agents/*.md`; Librarian remains native source.
- Do not add an orchestrator primary agent or a routing instruction file. Core commands that delegate run in the user's current primary agent and omit `agent:`.
- Example OpenCode config snippets are named `opencode.<package>.example.json`.
- Package READMEs should include what the package provides, non-goals, install steps, any required config, usage, model defaults, and restart requirements.
- Generated commands live in `generated/current/opencode/commands/*.md`. Use supported native frontmatter such as `description` and `agent` in their templates.

## File Conventions — Claude Code (`claude/`)

- Core subagents are generated into `generated/current/claude/agents/*.md` with `name`, `description`, and `model` frontmatter, plus `effort` for Claude models. Do not add `tools`: subagents inherit all tools, including skills and MCP tools. `developer` alone sets `disallowedTools`, so it cannot start another agent, child task, or thread. The `description` drives automatic delegation — keep it precise about when the agent should and should not be invoked. Oracle, Sol Reviewer, Astra Reviewer, and Fable Reviewer stay advisory through their prompts: they do not change the caller's work, but may use scratch worktrees for experiments.
- GPT-backed agents need Claude Code to run through CLIProxyAPI. Put their effort in the model's `(level)` suffix, not in `effort`. Keep model IDs in `scripts/manifest.mjs`.
- Core commands are generated into `generated/current/claude/commands/*.md` with `description`, optional `argument-hint`, and `disable-model-invocation: true`, so only the user can start them. `/show-program-design`, `/delegate`, `/delegate-deepseek`, and `/cross-review` omit that flag, so the main session can start them when `delivery.md` says so. They run in the main session (no `agent:` binding), so role instructions belong in the command body. Keep generated frontmatter values on single lines.
- `canonical/workflow/delivery.md` is the delivery workflow and is Claude Code only. It says when the main session starts each command; keep the commands free of their own copy of that policy. Keep each file in `rules/` a named link: the folder can hold the user's own rules.
- The shared workflow uses the conversation, Git, and the working tree, as for Codex. Do not reintroduce tickets, a required plan file, or hidden session state. A missing or unreachable subagent is reported, not substituted.
- Claude Code Contrarian is a T3 Code child task on GPT-6.3 Astra, not a subagent. `templates/claude/contrarian.md.njk` carries its dispatch steps and role into `/council`, `/delegate`, `/delegate-deepseek`, `/show-program-design`, and `second-opinions.md`; the `contrarian` constant in the manifest carries the model and `reasoningEffort`.
- `/delegate-deepseek` follows the `/delegate` procedure with a DeepSeek Developer that runs on OpenCode Go through T3 Code's `delegate_task`. The command carries the Developer role, and the manifest entry carries the model and `variant`. A missing DeepSeek Developer is reported; the `developer` subagent replaces it only when the main session chose the route itself. T3 Code cannot block tools for one OpenCode child, so the role starts with a `[delegated-developer]` line and the `second-opinions` plugin blocks the agent tools in that session. Keep the line in the template and the plugin in sync.
- `/cross-review` runs `fable-reviewer` as a Claude Code subagent and Astra Reviewer through T3 Code's `delegate_task`. The command carries the Astra reviewer role, and the manifest entry carries the Astra model and `reasoningEffort`. Astra runs in round 1 only, and the main session runs one Astra child task at a time, to stay inside the provider's usage limit.
- `/tour` writes one HTML page from `templates/claude/tour-page.html` and shows it with T3 Code's `html_render`; Claude Artifacts need a claude.ai login that the CLIProxyAPI setup does not use. The command is read-only for the repository and the pull request. Only the user starts it. Keep the shell's Mermaid version pinned and the shell free of Nunjucks delimiters. Keep the shell readable in dark mode with and without T3 Code's theme variables, and after a theme change.
- Keep the Librarian in `claude/agents/` and `claude/commands/` outside generation.
- Keep `claude/README.md` in sync when changing agents, commands, models, or proxy requirements — it is the package's contract. Remind users to restart Claude Code after changing agents or commands.

## File Conventions — Codex (`codex/`)

- Core custom agents are generated into `generated/current/codex/agents/*.toml` with `name`, `description`, and `developer_instructions`. Model and reasoning effort are set with normal Codex config keys. Do not set `sandbox_mode`; agents inherit the parent session's permissions.
- Core skills are generated into `generated/current/codex/skills/<skill>/SKILL.md` and use valid skill frontmatter. Each bundled workflow skill has `agents/openai.yaml` with `policy.allow_implicit_invocation: false`.
- Keep skill descriptions explicit about manual invocation and scope. Do not add an implicit router in `AGENTS.md`.
- Use Codex's built-in `explorer` for routine discovery instead of adding a duplicate Repo Scout.
- Keep optional packages under `codex/optional/` and make absence non-blocking unless a core skill declares the dependency required. `show-program-design` uses `show-me` to align on the program design at the end of a conversation, design only. `grill-me-architecture` is standalone and runs only at the user's request; `skills/` holds both shared sources.
- Keep `codex/link-global.sh` a scoped wrapper around the common generation/link implementation. It must not install dependencies, edit config, or change unrelated files.
- The shared workflow uses the conversation, Git, and the working tree. `delegate` keeps the user's main session in charge: it dispatches a Developer, reviews the diff, and directs corrections. `show-program-design` presents the approach, architecture, and important interfaces for alignment and stops; it does not gate `delegate` or require a plan file. Respect native Plan mode restrictions. Do not add tickets, a decomposition stage, or an approval gate between design and implementation. The workflow never removes user artifacts; cleanup belongs to the user.
- Agents carry no tool lists (except `disallowedTools` on the Claude Code `developer`), OpenCode `permission` blocks, or Codex sandbox modes in any harness. Prompts set their boundaries. Developers may submit authorized task-only local commits. Do not claim that their Git boundaries are mechanically enforced. Keep the Developer prompt contract and the delegate procedure's Git safety rules aligned.
- Keep `codex/README.md` in sync when changing skills, custom agents, lifecycle rules, permissions, or model defaults.
- Remind users to reload Codex after changing skills or custom agents.

## File Conventions — The Last Harness (`tlh/`)

- Prompt templates live in `tlh/prompts/*.md` and must stay flat; Pi's prompt discovery is not recursive.
- Use only supported prompt template frontmatter: `description` and `argument-hint`. The filename becomes the slash command name.
- Use the documented argument forms (`$1`, `$@`, `$ARGUMENTS`, `${@:-default}`) rather than inventing placeholders.
- Do not add skills to this package. A skill's description is injected into every system prompt and invites model-initiated invocation, which would change TLH's default architect behavior; prompt templates run only when the user types them.
- Keep the package out of profile-owned state: no `settings.json` edits, no agents, no extensions, no packages.
- Keep `tlh/link-global.sh` limited to named prompt template symlinks into `$PI_CODING_AGENT_DIR/prompts` (default `~/.the-last-harness/agent/prompts`).
- Prompt bodies should defer to TLH's own rules — architect's approval gate, `tk` ticket creation, and its consent-gated `oracle` and `contrarian` — rather than restating or overriding them.
- Remind users to run `/reload` in TLH after changing prompt templates.

## OpenCode Config Rules

- OpenCode config is strict; preserve `"$schema": "https://opencode.ai/config.json"` in example JSON files.
- Use an `agent` object keyed by agent name, not an array.
- Use `permission.task` objects for agent-to-subagent delegation.
- Permission rule order matters: broad deny rules go first, specific allow rules go later.
- Remind users to restart OpenCode after changing agent, command, instruction, or config files because OpenCode loads them at startup.

## Contribution Style

- Make the smallest correct change.
- Preserve the repo's copy-based, reversible setup style.
- Keep prompts direct, operational, and scoped to what the agent or command owns. The shared OpenCode/Codex workflow is intentionally lightweight: the user's normal agent keeps intent, delegation is opt-in, the implementation route is revised by building and integrating, and review and verification stay proportional to real uncertainty and impact. Do not reintroduce required plan templates, architecture tables, behavior IDs, verdict schemas, acceptance ledgers, or automatic review gates. The user's choices for Claude Code are an exception: `canonical/workflow/delivery.md` sets a delivery plan, a review step, and a handoff format. Do not copy them to OpenCode or Codex. The other exceptions are `/sol-review` (OpenCode and Claude Code only) and `/cross-review` (Claude Code only; its Astra reviewer needs T3 Code): their severity labels, verdict line, and finding list stay inside those manual commands and the conversation.
- Do not add backward-compatibility layers unless there is a concrete need.
- Avoid duplicating detailed package docs in multiple places; use root guidance for repo-wide rules and package READMEs for package-specific details.
- Keep files ASCII unless an existing file already needs non-ASCII.

## Verification

- Run `npm ci`, then `npm test`. Tests compare the entire native payload to committed golden fixtures and separately enforce manual-only Codex metadata and installation safety.
- Update fixtures only with explicit `npm run snapshots:update` after reviewing the intended output change. Review the fixture diff; never install snapshots.
- Use `git` for repository checks.
- Run `git diff --check` for tracked changes.
- For new untracked files, use `git diff --check --no-index -- /dev/null <file>` and treat exit code `1` as normal for a no-index diff if there is no whitespace-error output.
- Validate example JSON with `jq empty <file>`.
- Validate Codex TOML and YAML with available parsers.
- Check shell helpers with `bash -n <file>`, and `shellcheck` when it is available.
- Re-read changed Markdown prompts before finalizing to catch stale command names, unsupported frontmatter, or copied instructions that do not fit the target harness.

## Git Hygiene

- The worktree may contain user or other-agent changes. Do not revert unrelated changes.
- Before committing, inspect status, diff, and recent log.
- Stage only intended files.
- Do not amend, force-push, or use destructive git commands unless the user explicitly asks.
