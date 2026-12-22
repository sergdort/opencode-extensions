---
description: Delegate agreed work to a Developer subagent and review the result in this session, including spikes and prototypes
---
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
