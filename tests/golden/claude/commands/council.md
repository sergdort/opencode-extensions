---
description: Ask oracle and contrarian for independent views on the current question in parallel, then judge them and continue the discussion
argument-hint: "[question or notes]"
disable-model-invocation: true
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Cross-review accepts an optional Git base or range, followed by notes. Tour accepts an optional pull request number or URL, stack, or Git range, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task; commands that consult it say how to start it. Use `fable-reviewer` only for `/cross-review`, or when the user asks for a Fable review. Independent review is optional and based on uncertainty and impact, unless the user's instructions require it for a step. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. You may start `/show-program-design`, `/delegate`, `/delegate-deepseek`, `/cross-review`, and `/tour` yourself when the user's instructions route work to them. Do not automatically invoke any other workflow command; ask the user to invoke it.

Convene a council on the question this conversation is working on. `oracle` and `contrarian` give independent views in parallel; you judge them and continue the discussion with the user.

`$ARGUMENTS`

## Frame The Question

- The question is the design choice, diagnosis, plan, or change the conversation is converging on, plus any notes supplied here. If it is unclear, ask one focused question; never invent it.
- Write one neutral brief: the problem, the goal and real constraints, the options under consideration, and the relevant paths, diff, or evidence. Leave out your preferred answer, so members judge the problem and not your reading of it.
- Inspect the repository only enough to point members at the right files. Do not do their analysis for them.

## Consult

- Dispatch `oracle` and `contrarian` in parallel with the same brief. Ask `oracle` for its own assessment and recommendation. Ask `contrarian` to attack the most load-bearing option or assumption.
- Members do not change the work. When the question is a review of a change, ask each for a score out of 10 as a signal, not a gate.
- If a member is missing or fails, say so and continue with the other. Do not substitute another role or model.

## Judge

- Check each consequential finding against the code before relying on it. Agreement between members is not proof; one evidenced objection outweighs two unsupported opinions.
- Merge duplicates. Show where members agree, where they disagree, and which side the evidence supports.
- Give your recommendation, what changed in your view because of the council, and the open questions for the user. If a score was requested and a member gave none, write `no score`; never invent one.

## Rounds And Scope

- One round by default. Offer another round only after material changes or for a focused follow-up on a disagreement, and ask the user first.
- Keep the council on the question. Drop suggestions outside it, and do not accumulate speculative improvements.
- Do not implement during the council. Implementation starts only when the user asks, directly or with `/delegate`.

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
