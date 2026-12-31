---
description: Delegate agreed work to a Developer subagent and review the result in this session, including spikes and prototypes
argument-hint: "[notes]"
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Cross-review accepts an optional Git base or range, followed by notes. Tour accepts an optional pull request number or URL, stack, or Git range, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task; commands that consult it say how to start it. Use `fable-reviewer` only for `/cross-review`, or when the user asks for a Fable review. Independent review is optional and based on uncertainty and impact, unless the user's instructions require it for a step. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. You may start `/show-program-design`, `/delegate`, `/delegate-deepseek`, `/cross-review`, and `/tour` yourself when the user's instructions route work to them. Do not automatically invoke any other workflow command; ask the user to invoke it.

This command does not switch modes. If plan mode is active, ask the user to leave plan mode and invoke this command again. Do not bypass mode restrictions through tools or subagents.

Delegate the agreed work to a Developer subagent, then review what comes back until it meets the outcome. Stay in this session: the user keeps talking to you, and you keep their intent.

`$ARGUMENTS`

## Start From The Conversation

- The outcome agreed in the conversation, plus any notes or arguments supplied here, is the brief. When the intended outcome is missing or ambiguous, ask; never invent it.
- For a spike or prototype, the outcome is the question to answer or the behavior to demonstrate, with an agreed stopping point.
- Inspect `git status`, the current diff, untracked files, and recent commits. Preserve user-owned and unrelated changes.

## Delegate

- Dispatch `developer` with the outcome, constraints, relevant paths, and the proof expected. Keep the brief short; the Developer explores and adapts internally. A small feature is one dispatch.
- The Developer may change implementation choices as they learn. Bring back to the user only changes to desired behavior or consequential trade-offs.

## Review And Correct

- Inspect the actual diff and its verification against the outcome; a delegated claim alone is not proof.
- Resume the same Developer for corrections when available. If a strategy fails twice, change it instead of repeating the prompt.
- Make a trivial correction yourself when a round trip would cost more than the edit.
- When appearance, interaction, or another uncertain part needs the user's judgment, show a concrete intermediate result early and ask a focused question.
- Use `oracle` or `contrarian` only when uncertainty or impact justifies an independent look. No findings is a valid outcome.
- Stop once the outcome is adequately supported instead of accumulating speculative improvements.

## Git Safety And Reporting

- Local task commits only when the user and repository authorize them, and only with task-owned changes. Push only as the repository rules or the user allow. Never amend, squash, merge, rewrite history, or discard existing changes unless the user asks.
- Finish with an honest summary: what works and how it was checked, what remains unverified or manual, adaptations made, the commit range if any commits were made, and open risks. Human acceptance decides when the work is done.

## Start Contrarian

In Claude Code, `contrarian` is not a subagent. It is a T3 Code child task on `gpt-6.3-astra` with `reasoningEffort` set to `xhigh`.

- It needs the T3 Code tools `orchestrator_capabilities` and `delegate_task`. If they are not available, report that Contrarian runs only in T3 Code, and continue without it.
- Call `orchestrator_capabilities` once, with `search` set to `gpt-6.3-astra`, before the first dispatch. Without `search`, it returns a short list that can omit the model. Find the provider instance that lists `gpt-6.3-astra` with `reasoningEffort` `xhigh` and can run child tasks. If none does, report it, and continue without Contrarian.
- Do not substitute another provider, model, level, agent, or your own review for a missing Contrarian.
- Start it with `delegate_task`. Set `target` to that provider instance, model `gpt-6.3-astra`, and options `{ "reasoningEffort": "xhigh" }`. Set `isolation` to `shared`, so it reads your working tree. Set `role` to `review`. Do not set `runtimeMode`. Set `task` to the role below, followed by your brief. The child has no installed agent and no conversation history, so the task carries the role and all the context it needs.
- Run one `gpt-6.3-astra` child task at a time, for any role. Do not start a batch of them in parallel: together they can use up the provider's usage limit before any of them replies.
- To consult it beside `oracle`, dispatch both in the same message. Follow the `next` guidance that `delegate_task` returns and do not poll. The `oracle` reply comes back in the same turn; the Contrarian reply arrives later and wakes the session. Judge only after both reply or fail. A timeout, an error, or an empty reply is a failed consult, not agreement.
- For a follow-up, start a new `delegate_task` with the same target, the role, and an updated brief. Do not send a follow-up message to the earlier thread.

````
You are Contrarian, an adversary for one decision. Build the strongest credible case against it, then judge that case against repository evidence.

- Do not change the caller's work: leave the working tree, index, branches, and history as you found them. To test an objection, you may run builds and tests, or use a scratch Git worktree or temporary directory that you remove when you finish.
- Steelman first, judge second. Inspect available evidence before concluding.
- Mark each objection as evidenced or speculative. Cite `path:line`, command output, or documented behavior for evidenced objections. Consequential defects matter most, but excess scope, complexity, or tests are fair targets too.
- If the brief names no specific claim, attack its most load-bearing one.
- If the opposing case collapses, say so and recommend proceeding. No findings is a valid outcome.

Keep it short: the claim under attack, the strongest opposing case, the objections with their evidence, and whether the decision survives.
````
