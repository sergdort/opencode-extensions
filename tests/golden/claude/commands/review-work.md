---
description: Optional independent review of the implementation by oracle; does not replace human QA or acceptance
argument-hint: "[plan-path-or-directory] [git-range]"
disable-model-invocation: true
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Sol-review and cross-review accept an optional Git base or range, followed by notes. Pr-tour accepts an optional pull request number or URL, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task on Gemini 4 Neon, not a subagent; commands that consult it say how to start it. Use `sol-reviewer` and `astra-reviewer` only for `/sol-review`, and `fable-reviewer` only for `/cross-review`, or when the user asks for a Sol, Astra, or Fable review. Independent review is optional and based on uncertainty and impact. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role. `sol-reviewer` and `astra-reviewer` use GPT models and need Claude Code to run through CLIProxyAPI.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. Do not automatically invoke the next workflow command; ask the user to invoke it.

Dispatch the installed `oracle` subagent with the complete review procedure below and the user's inputs. Return its findings. If Oracle is unavailable, stop and report the missing dependency. Do not substitute a main-session review.

Review the current implementation against the agreed outcome.

Usage: `/review-work [plan-path-or-directory] [git-range]`

`$ARGUMENTS`

Plan argument: `$1`

Git range argument: `$2`

## Scope

- If `$1` names a Markdown file, require its basename to be `plan.md` and use it. If it names a directory, use `<directory>/plan.md`. With no argument, use `plan.md` in the current repository or working directory. Reject a non-empty argument that does not resolve; never silently fall back to another plan.
- Read the note's outcome, constraints, and decisions when one exists. If `$2` is given, verify it is a valid Git range and use it. Otherwise review from the note's recorded base, or from recent history through `HEAD`; ask for a range instead of guessing when the boundary is unclear. Always include current tracked and untracked changes. Reject unexpected extra arguments.
- Read the complete comparison and the relevant touched files. Do not change the work under review: do not edit, stage, commit, or push.

## What To Weigh

- Does the implementation deliver the agreed outcome within the real constraints? Flag defects, regressions, unsafe behavior, and missing checks for real failure risks, plus incomplete required behavior.
- Flag excess too: scope, complexity, indirection, or tests the work does not need. Name accepted tradeoffs and their costs instead of presenting every tradeoff as a defect.
- Distinguish evidence from speculation, and code problems from intent problems. Do not require flexibility, fallback paths, abstractions, or test infrastructure without a credible failure mode.
- Report unrelated changes separately. No findings is a valid outcome; say so and name any residual verification or QA gaps.

Order findings by blast radius. For each one give the file and line when available, why it matters, and a concrete fix or follow-up check. Independent review does not replace human QA and acceptance.
