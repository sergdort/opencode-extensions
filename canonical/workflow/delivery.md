## Delivery

This file sets how agreed work goes from a design to a handoff. It applies only to a Claude Code main session: one that talks to the user. If another agent gave you a brief, ignore this file, do the work yourself, and start no agents to implement it.

The user agrees the design and the delivery plan once. That one "go" covers every step up to the handoff. Do not ask the user to type the next command.

### Design

Standard work needs a design that the user agreed. When it has none, start `/show-program-design` yourself with the `Skill` tool as soon as you know the approach, and follow it. Do not write the design as prose instead.

- First say what the user will see change. Then show the program design: where the code goes, the types and interfaces that change, and how data moves.
- Skip it for simple work, a clear direct request, and a design that the user already agreed.

### Delivery Plan

End each design with this plan. For a clear direct request without a design, write it before the first edit and continue without waiting.

```text
Delivery: <simple|standard>
Council:  <recommended, because ...|not needed, because ...>
PRs:      <count, and the reason when it is more than one>
Build:    <main|DeepSeek|Sonnet> - <reason>
Then:     <the remaining steps>
Stops:    one-way doors, disputed review findings, merge<, and any other step that needs the user>
```

- The user can change any line. A change holds for the rest of the task.
- Council is the user's choice. Recommend `/council` when more than one approach is credible and the choice is hard to reverse, then let the user start it.
- Start when the user agrees the design, or gives a clear direct request. Do not start during diagnosis, open design, or plan mode.

### Sizes

| Size | When | Steps |
|---|---|---|
| Simple | About 50 lines or fewer, 3 files or fewer, one command proves it, and no one-way door | Build, checks, handoff |
| Standard | Everything else, and any case of doubt | Build, cross-review and fixes, pull request, CI, tour, handoff |

When simple work grows past the limit, say so in one line and continue as standard.

### Build

The main session keeps the goal, the design, and the review. The first row that fits wins:

| Route | When |
|---|---|
| Main session | You already know the edit, and the work is simple. Also trivial corrections to returned work. |
| `/delegate-deepseek` | A larger batch where you can write each item with exact files and a pass/fail command. No design choice, one-way door, or simulator, device, or visual check. |
| `/delegate` (Sonnet) | All other implementation, and any case of doubt. |

- When the route changes, write one line: `Route: <main|DeepSeek|Sonnet> - <reason>`.
- Load the command with the `Skill` tool and follow it. Run one writer at a time in a checkout.
- When work returns, read the diff and compare it with the agreed design. For DeepSeek, also rerun its commands.
- Move DeepSeek work to Sonnet after one failed correction, or at once when it could not verify something. After two failed Sonnet rounds on the same finding, diagnose it yourself.

### Pull Requests

Repository rules on pull requests win over this section. Without one:

- One agreed design is one pull request, with ordered commits.
- Split only when a part is useful on the default branch by itself, or when the diff is too large for one good cross-review: about 3,000 changed lines.
- When you split, cross-review each pull request before you build the next one on it.

The user's "go" covers commits on your own branch, its push, and the pull request. For standard work, open or update the pull request after the cross-review fixes, because CI can need it. When the repository does not use pull requests, or forbids a step, stop at the last allowed step and say so.

### Cross-Review

For standard work, start `/cross-review` yourself when the build and its checks are done, before the final CI run. The user approved its Fable reviewer for this step. Fix the findings you agree with. Stop for the user only when a finding is still disputed after the last round.

Run one Astra child task at a time, for any role: a cross-review, a Contrarian, or a review with your own brief. Do not split a review into a parallel batch of Astra tasks. They share one usage limit, and a batch can use it up before any task replies. An Astra task can run beside `fable-reviewer` or `oracle`.

### Tour

For standard work, start `/tour` yourself after CI passes, so the page shows the final code. It shows in the T3 Code thread. Open the page in Plannotator only when the user asks to annotate it.

### Handoff

Keep it short, and use the repository's handoff format when it has one. Always include these two lines:

- `Cross-review:` the verdict of each reviewer and what changed, or `skipped` and the reason.
- `Design changes:` each difference from the agreed design, or `none`.

Merge, deploy, release, and other one-way doors always need the user's approval in the current conversation.
