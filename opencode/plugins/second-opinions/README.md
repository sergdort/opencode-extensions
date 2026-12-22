# Second Opinions Plugin

An OpenCode V2 server plugin that appends a short "when to consult Oracle or Contrarian" policy to the system prompt of selected primary agents (default: `build`).

Subagent descriptions alone rarely lead `build` to ask for a second opinion. This plugin adds the trigger rule only to the agents you choose, so subagents (Oracle, Contrarian, Developer, Explore) never see it and do not start delegating on their own.

## What It Provides

- `index.ts`: registers a `context` session hook. For each model call by a listed agent, it appends `policy.md` as one system text part.
- `policy.md`: the trigger rule. Claude Code uses its own copy, `templates/claude/second-opinions.md.njk`, which adds the steps to start Contrarian in T3 Code and installs as `~/.claude/second-opinions.md`; see the Claude Code README. Keep the trigger rules in both files in sync. It names a few moments (choosing between viable approaches, fixing an inferred root cause, reporting a non-trivial change done). These moments count only when the work touches a high-risk area. The file also lists when to skip.

The appended text changes only the outgoing model call. It is not saved in session history or configuration. The text is constant, so prompt caching still works.

## Delegated Sessions

`/delegate-deepseek` starts a top-level `build` session through T3 Code. T3 Code cannot select another agent, and its session rules allow every tool and win over agent rules. So this plugin does the blocking:

- A prompt with the line `[delegated-developer]` marks the session. The mark is a session instruction entry, so it survives compaction and restarts.
- For each prompt in a marked session, the plugin adds deny rules after the existing session rules: `subagent`, `opencode_session_create`, `automation_create`, and the T3 Code tools `delegate_task`, `create_threads`, and `t3_thread_launch`.
- A marked session does not get the second-opinions policy.

Other sessions do not change. The block is not airtight: the session keeps its shell, so it could start another agent CLI. The role text forbids that.

## Non-Goals

- No model routing, effort dial, or agent switching.
- No new agents, commands, or TUI changes.
- No tool rules outside delegated sessions.
- No changes to `AGENTS.md`, global instructions, or agent definitions.
- Not part of core generation. Codex has no equivalent hook.

## Requirements

- OpenCode V2.
- The `oracle` and `contrarian` subagents installed, for example by `opencode/link-global.sh`.

## Install

Add this directory's absolute path to `plugins` in `~/.config/opencode/opencode.json(c)` or in a project config:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/absolute/path/to/opencode-extensions/opencode/plugins/second-opinions"]
}
```

Relative paths resolve from the config file that contains them. Plugin arrays from different config layers are merged.

## Configuration

To choose which agents receive the policy, use the object form:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "/absolute/path/to/opencode-extensions/opencode/plugins/second-opinions",
      "options": { "agents": ["build", "plan"] }
    }
  ]
}
```

`agents` defaults to `["build"]`. Edit `policy.md` to tune the trigger rule. It is read once at plugin startup.

## Usage

Work in `build` as usual. When a listed moment occurs in a high-risk area, the agent should consult `oracle` or `contrarian` on its own, or explain in one line why it skipped. You can still mention `@oracle` or `@contrarian` directly at any time.

Check that the plugin loaded:

```bash
opencode api get "/api/plugin?location[directory]=$PWD"
```

## Model Defaults

None. The plugin does not choose models. Oracle and Contrarian use the models set for them in your config, or the parent session's model when none is set.

## Restart

After changing `plugins` or `policy.md`, restart the service if the change does not reload automatically:

```bash
opencode service restart
```

## Undo

Remove the `plugins` entry and restart the service.
