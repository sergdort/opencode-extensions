---
description: Show the program design for agreed work with show-me so the approach, architecture, and key interfaces are aligned before building; design only
argument-hint: "[notes]"
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Cross-review accepts an optional Git base or range, followed by notes. Tour accepts an optional pull request number or URL, stack, or Git range, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task; commands that consult it say how to start it. Use `fable-reviewer` only for `/cross-review`, or when the user asks for a Fable review. Independent review is optional and based on uncertainty and impact, unless the user's instructions require it for a step. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. You may start `/show-program-design`, `/delegate`, `/delegate-deepseek`, `/cross-review`, and `/tour` yourself when the user's instructions route work to them. Do not automatically invoke any other workflow command; ask the user to invoke it.

Plan mode is optional; this command does not switch modes. Follow the active mode's restrictions. In any mode, do not implement product changes or delegate implementation during this command.

Show the program design for the work this conversation has been converging on, so the user can align on the approach, core architecture, and important interfaces before anything is built. Design only: do not implement product changes or dispatch Developers.

`$ARGUMENTS`

## Build On What Is Known

Read the relevant conversation, prototypes, any notes the user points to, and the current code. Summarize the outcome, real constraints, and evidence already established. Do not restart requirements discovery or repeat answered questions. Inspect the repository before asking for facts it can answer. Ask focused questions only about gaps that change the outcome, a material constraint, or a consequential design choice.

## Make The Program Design Concrete

Load `show-me` and use it to explain the proposed program design. Show where the behavior belongs, how the relevant components interact, and how data or state moves. Use real paths, types, interfaces, or small code sketches where they help the user judge the design. Include only the detail needed for this work; no fixed set of diagrams or sections is required. Use inline sketches or diagrams when file writes are restricted. Do not write visual artifacts when the active mode forbids them.

Explain the important choices and their trade-offs. Recommend an approach from the available evidence; do not ask the user to choose private names, helper signatures, fixtures, or other local implementation details. A prototype may already contain the right design: identify what to keep and what needs refinement instead of inventing a replacement structure.

Separate observed behavior from assumptions that still need implementation evidence. The design is the current approach and can change as code is built and integrated; internal changes can proceed and be reported, while changes to product intent or consequential trade-offs return to the user. Identify a useful first step for implementation without requiring a task breakdown.

`grill-me-architecture` runs only when the user requests it. You may recommend it once for a specific decision that is expensive to reverse, then continue unless the user chooses it.

Ask `oracle` or `contrarian` for an independent look only when the uncertainty or blast radius justifies it. No findings is a valid outcome.

## Handoff

Present the program design with its supporting visuals, important choices, assumptions, and first step. Discuss consequential feedback and revise the design in the conversation. Write a note to a file only when the user asks for one; keep it lightweight, with enough text to understand the design without its visuals, and no template or identifiers.

End the design with the delivery plan from your delivery rules. Then stop. Implementation starts when the user agrees: their "go" starts the build and the other steps of the plan. Do not ask them to type a command.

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
