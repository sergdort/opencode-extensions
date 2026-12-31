Run a correctness review loop on the current change with two independent reviewers on models from different vendors: `fable-reviewer`, a Claude Code subagent, and Astra Reviewer, a T3 Code child task on `{{ astra.model }}` with `{{ astra.option }}` set to `{{ astra.level }}`. They run the same review in parallel and find bugs and edge cases; you merge and judge their findings and make the fixes. Astra Reviewer runs in round 1 only; `fable-reviewer` alone does the re-check. Design and architecture review belong to `oracle` and `contrarian`, not to this command.

`{{ inputs.arguments }}`

## Requirements

- Astra Reviewer needs the T3 Code tools `orchestrator_capabilities` and `delegate_task`. If they are not available, report that Astra Reviewer runs only in T3 Code, and continue with `fable-reviewer` alone.
- Call `orchestrator_capabilities` once, with `search` set to `{{ astra.model }}`, before the first dispatch. Without `search`, it returns a short list that can omit the model. Find the provider instance that lists `{{ astra.model }}` and can run child tasks. If no provider offers that model with `{{ astra.option }}` `{{ astra.level }}`, report it, and continue with `fable-reviewer` alone.
- Do not substitute another provider, model, level, agent, or a main-session review for a missing reviewer.
- Start one Astra Reviewer for the whole change. Do not split the change over several Astra tasks, and do not start it while another `{{ astra.model }}` child task of this session runs: wait for that task to finish, then dispatch both reviewers. Parallel tasks can use up the provider's usage limit before any of them replies.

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
- Astra Reviewer: dispatch it with `delegate_task`. Set `target` to the provider instance from `orchestrator_capabilities`, model `{{ astra.model }}`, and options `{ "{{ astra.option }}": "{{ astra.level }}" }`. Set `isolation` to `shared`, so the reviewer reads your working tree; a worktree leaves uncommitted changes out. Set `role` to `review`. Do not set `runtimeMode`. Set `task` to the role below, followed by the brief. The child has no installed agent, so the task carries the role.

````
{% include "canonical/roles/correctness-reviewer.md" -%}
````

- Do not edit the scoped files while the reviews run. Wait for both replies. For Astra Reviewer, follow the `next` guidance that `delegate_task` returns and do not poll. A timeout, an error, or an empty reply is not approval.
- When both reviewers finish or fail, run `git status --short` again. If a reviewer changed the working tree, report it. Do not keep or revert those changes without asking.
- If one reviewer is missing or fails, or its reply has no `VERDICT` line, report it and continue with the other. If both fail, report it and stop.

## Answer Findings

Merge findings that describe the same defect into one entry that keeps both IDs, such as `F2/A1`. Agreement between reviewers is not proof, and a finding from one reviewer is not weaker for that. Check each finding and its severity against the code yourself. Another path, a rare case, or a small cost is a nit, whatever its label.

- Agree: make the smallest fix. Prefer to delete or narrow code over a new lock, cache, helper, or option. Add one focused test that fails without the fix only when the intent needs it.
- Disagree: say why, with evidence such as `file:line`, a test, or command output.
- Nit or out of scope: decline in one line and list it as a follow-up.

Keep a short list in the conversation: ID, severity, and outcome (`fixed`, `disagree`, or `declined`) with evidence. Re-run the checks and `git diff --shortstat <base>`. If the review grew the diff, cut first. Do not agree just to end the loop.

## Second Round

- Two rounds in total: round 1 is the full review, round 2 is the check. Run more rounds only when the user asks.
- Start round 2 only when you fixed or disputed a `blocker` or `should`, or changed behavior code after round 1. Skip it when every reviewer that replied approved or returned only nits, or when you changed only comments, docs, or formatting.
- Run `fable-reviewer` alone. Resume it when the harness supports it; otherwise dispatch a fresh one with the round 1 brief. Do not start Astra Reviewer again or send a message to its round 1 thread, unless the user asks.
- Send it the merged finding list with outcomes and evidence, the same base diff, and the change since round 1. Ask it to check only the open IDs, including Astra Reviewer's, and the changed code.
- If `fable-reviewer` did not reply in round 1, skip round 2. In that case, or when it fails in round 2, check the fixes yourself.

## Finish

- Agreed: no `blocker` or `should` open, no concern of your own, and `APPROVE` from `fable-reviewer` in round 2. When round 2 was skipped because it was not needed, `APPROVE` or only nits from every reviewer that replied in round 1. If only one reviewer replied, say that the review used one model.
- Not re-checked: you fixed a `blocker` or `should`, and `fable-reviewer` did not check the fix. This is not agreement. Say so in the report.
- Not agreed: a finding is still disputed after the last round. Show both sides in two or three lines each. The user decides. The end of the rounds is not approval.
- Do not commit or push as part of this command; the user's delivery steps and the repository rules decide what follows. Report the rounds, which reviewers replied and their models and levels, what changed because of the review, the diff size before and after, and the fixed and declined findings with reasons.
