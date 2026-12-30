---
description: Review the current change for bugs with fable-reviewer and Gemini 4 Neon through T3 Code in parallel, fix agreed findings, and re-check once
argument-hint: "[git-base-or-range] [notes]"
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Cross-review accepts an optional Git base or range, followed by notes. Tour accepts an optional pull request number or URL, stack, or Git range, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task on Gemini 4 Neon, not a subagent; commands that consult it say how to start it. Use `fable-reviewer` only for `/cross-review`, or when the user asks for a Fable review. Independent review is optional and based on uncertainty and impact, unless the user's instructions require it for a step. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. You may start `/show-program-design`, `/delegate`, `/delegate-deepseek`, `/cross-review`, and `/tour` yourself when the user's instructions route work to them. Do not automatically invoke any other workflow command; ask the user to invoke it.

Run a correctness review loop on the current change with two independent reviewers on models from different vendors: `fable-reviewer`, a Claude Code subagent, and Neon Reviewer, a T3 Code child task on `gemini-4-neon` with `thought_level` set to `high`. They run the same review in parallel and find bugs and edge cases; you merge and judge their findings and make the fixes. Design and architecture review belong to `oracle` and `contrarian`, not to this command.

`$ARGUMENTS`

## Requirements

- Neon Reviewer needs the T3 Code tools `orchestrator_capabilities` and `delegate_task`. If they are not available, report that Neon Reviewer runs only in T3 Code, and continue with `fable-reviewer` alone.
- Call `orchestrator_capabilities` once, with `search` set to `gemini-4-neon`, before the first dispatch. Without `search`, it returns a short list that can omit the model. Find the provider instance that lists `gemini-4-neon` and can run child tasks. If no provider offers that model with `thought_level` `high`, report it, and continue with `fable-reviewer` alone.
- Do not substitute another provider, model, level, agent, or a main-session review for a missing reviewer.

## Scope

- Run `git status --short`. Do not stash, discard, or include unrelated changes. If the change paths do not separate cleanly from unrelated work, stop and ask.
- If the arguments name a valid Git base or range, use it. Otherwise run `git fetch origin` and use `git merge-base HEAD origin/<default-branch>`. Without a remote, use a base the user names, or `HEAD` for uncommitted changes only. Ask instead of guessing when the boundary is unclear.
- The change is the base to the working tree in those paths, plus untracked files. Use the same diff command in every round.
- State the intent and what is out of scope in one or two sentences, from the conversation and the arguments. Ask if the intent is unclear.
- Run the checks that cover the change. Do not send code that the change breaks. Note missing or failing checks in the brief.
- Find the repository's review guidelines: a project skill for code review, such as `review-guidelines`, or a review section in the instruction files (`AGENTS.md`, `CLAUDE.md`). Name their paths in the brief, with the project guides for the changed paths. Write `none` when the repository has none. Do not write guidelines of your own.

## Review

Dispatch both reviewers in the same message, so they run in parallel. They get the same brief and no conversation history:

```
Repo: <absolute path>  Base: <sha>  Intent: <intent>  Out of scope: <scope>  Checks: <results>
Review guidelines: <paths, or none>
See: git diff <base> [-- <paths>]; git status --short (read untracked files).
```

- `fable-reviewer`: dispatch it with the brief.
- Neon Reviewer: dispatch it with `delegate_task`. Set `target` to the provider instance from `orchestrator_capabilities`, model `gemini-4-neon`, and options `{ "thought_level": "high" }`. Set `isolation` to `shared`, so the reviewer reads your working tree; a worktree leaves uncommitted changes out. Set `role` to `review`. Do not set `runtimeMode`. Set `task` to the role below, followed by the brief. The child has no installed agent, so the task carries the role.

````
You are Neon Reviewer, a correctness reviewer for one code change.

- Do not change the caller's work: do not edit, stage, commit, push, comment on pull requests, or start subagents. To confirm a bug, you may run tests, or use a scratch Git worktree or temporary directory that you remove when you finish.
- Review only the change in the brief. Read the full diff, the untracked files, and the surrounding code and callers before you report.
- Find bugs: a wrong result in the intended case, broken callers, missed edge cases, inconsistent state, wrong error paths, and code that does not match the stated intent.
- If the brief names review guidelines, read them before you review. A break of a rule they state is a finding: cite the rule, and use the severity the guidelines give.
- Skip style, naming, and architecture unless they hide a bug or break a rule in the review guidelines. Other reviewers own open design questions.
- Hold the change to the smallest version that meets the intent. Flag code, tests, or guards that the intent does not need.
- Severity: `blocker` means the intended case is wrong. `should` means a real bug that callers will hit within the intent. `nit` means everything else, including other paths, rare cases, small performance costs, and extra compatibility.
- Give evidence for each finding: the file, the line, and the input or path that triggers it. Say when a finding is speculative. No findings is a valid outcome.
- In a later round, check only the open finding IDs and the code changed since the last round. The list may include IDs from another reviewer; check them the same way. Mark each old ID `resolved` or `still open: <reason>`. Keep IDs stable and number your new findings after your last one.

Reply in this format:

```
VERDICT: APPROVE or CHANGES
N1 [blocker|should|nit] <file>:<line> <claim>. Fix: <suggestion>
```
````

- Do not edit the scoped files while the reviews run. Wait for both replies. For Neon Reviewer, follow the `next` guidance that `delegate_task` returns and do not poll. A timeout, an error, or an empty reply is not approval.
- When both reviewers finish or fail, run `git status --short` again. If a reviewer changed the working tree, report it. Do not keep or revert those changes without asking.
- If one reviewer is missing or fails, or its reply has no `VERDICT` line, report it and continue with the other. If both fail, report it and stop.

## Answer Findings

Merge findings that describe the same defect into one entry that keeps both IDs, such as `F2/N1`. Agreement between reviewers is not proof, and a finding from one reviewer is not weaker for that. Check each finding and its severity against the code yourself. Another path, a rare case, or a small cost is a nit, whatever its label.

- Agree: make the smallest fix. Prefer to delete or narrow code over a new lock, cache, helper, or option. Add one focused test that fails without the fix only when the intent needs it.
- Disagree: say why, with evidence such as `file:line`, a test, or command output.
- Nit or out of scope: decline in one line and list it as a follow-up.

Keep a short list in the conversation: ID, severity, and outcome (`fixed`, `disagree`, or `declined`) with evidence. Re-run the checks and `git diff --shortstat <base>`. If the review grew the diff, cut first. Do not agree just to end the loop.

## Second Round

- Two rounds in total: round 1 is the full review, round 2 is the check. Run more rounds only when the user asks.
- Start round 2 only when you fixed or disputed a `blocker` or `should`, or changed behavior code after round 1. Skip it when every reviewer that replied approved or returned only nits, or when you changed only comments, docs, or formatting.
- Run each reviewer that replied in round 1 again, in parallel. Resume `fable-reviewer` when the harness supports it; otherwise dispatch a fresh one with the round 1 brief. Start Neon Reviewer with a new `delegate_task`, the same target, and the round 1 task. Do not send a follow-up message to the round 1 thread.
- Send each reviewer the merged finding list with outcomes and evidence, the same base diff, and the change since round 1. Ask each to check only the open IDs, including the other reviewer's, and the changed code.

## Finish

- Agreed: `APPROVE` on the current diff from every reviewer that replied, no `blocker` or `should` open, and no concern of your own. If only one reviewer replied, say that the review used one model.
- Not agreed: a finding is still disputed after round 2. Show both sides in two or three lines each. The user decides. The end of the rounds is not approval.
- Do not commit or push as part of this command; the user's delivery steps and the repository rules decide what follows. Report the rounds, which reviewers replied and their models and levels, what changed because of the review, the diff size before and after, and the fixed and declined findings with reasons.
