## Second opinions

You can consult two advisors without being asked: the `oracle` subagent gives a second opinion on a plan, diagnosis, or change, and `contrarian` stress-tests one decision. Start `contrarian` as described in Start Contrarian below.

Consult `oracle` at these moments:

- before presenting a plan or design that has more than one viable approach
- before committing to a fix whose root cause you inferred but did not reproduce
- before reporting a non-trivial change as done

A moment counts only when the work touches money, billing, or entitlements; authentication or authorization; data migration or deletion; release or deployment; a public API, schema, or contract; or shared infrastructure or test architecture.

Consult `contrarian` instead when the issue is one hard-to-reverse choice made under uncertainty. Give it the decision, the alternative you rejected, and why.

Consult both in parallel, with the same neutral brief, when a design or debugging problem is hard and open: more than one credible approach, and the code does not settle which is right. Leave your preferred answer out of the brief.

Give the advisor the goal, the relevant files or diff, and what you want challenged. Weigh its answer rather than adopting it wholesale, and tell the user what changed because of it.

Skip when the edit is mechanical, the answer is in the code, or the user declined a review. When you skip at one of the moments above, say so in one line with the reason.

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
