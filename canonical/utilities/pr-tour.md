Make one HTML page that tours a pull request for its author, and show it in this T3 Code thread so the user can read it on a phone. The page puts the core contracts, behavior, and decisions first, and sums up the plumbing in one list. It is not a review: report a defect you find, but do not fix it here.

`{{ inputs.arguments }}`

## Boundaries

- Do not change the working tree, the index, branches, the pull request, or its comments. `git fetch` is allowed. Write only the page file.
- The page needs the T3 Code tools `html_preview` and `html_render`. If they are not available, write the page, give its path, and say that it shows only in T3 Code.
- Do not publish the page anywhere else unless the user asks.

## Find The Pull Request

1. Use the pull request number or URL from the arguments. Otherwise use the pull request for the current branch: `gh pr view --json number`. If there is none, stop and ask.
2. Get the facts: `gh pr view <pr> --json number,title,url,body,baseRefName,headRefOid,additions,deletions,changedFiles,files,commits`.
3. Get the diff: `gh pr diff <pr>`.
4. Read code at the head commit, not in the working tree: `git show <headRefOid>:<path>`. If the commit is missing, run `git fetch origin <headRefOid>` or `git fetch origin pull/<number>/head`. Read enough of each changed file to explain it correctly.

## Find The Decisions

Read the sources in this order and keep the source of each decision:

1. This conversation, when the pull request was made in this thread: agreed designs, council results, review findings, and the user's choices. Tag: `Conversation`.
2. The pull request description. Tag: `PR`.
3. Commit messages. Tag: `Commit`.
4. Decision records that the repository keeps, such as ADRs or a decision log. Tag: `Record`.
5. Code comments. Tag: `Comment`.

A choice that the code makes and no source states is `Implicit`. A `Comment` or `Implicit` decision was probably not agreed with the user, so link it under "Look at".

If a record disagrees with the code, put a callout next to the code. State what the record says and what the code does. Do not decide which one is correct.

## Select The Content

- Core: new or changed contracts (types, protocols, public functions, schemas, routes), rules that change behavior, changes to how data flows, and risky code such as concurrency, persistence, migration, security, and deletion.
- Plumbing: call sites that pass a new argument, renames, moves, previews, fixtures, generated files, and strings. Do not show it. Sum it up in the "Not shown" list, one line for each group.
- Budget: the shown diff lines plus the test names must be at most 20% of the additions plus deletions. For a pull request with fewer than 100 changed lines, show what the core needs. Show only the changed lines and the context that explains them. Cut the rest with a gap line or a comment such as `// ...`.
- Remove import lines, unchanged signatures that the reader does not need, and repeated code. Keep code lines short; the page is about 360px wide on a phone.

## Order The Page

1. Title and meta line.
2. TL;DR box. One "Before:" sentence and one "Now:" sentence, in plain words. Then "Look at": one to three links to the sections that need the user's attention, with the reason, such as an implicit decision, a record that disagrees, or a risk.
3. "How it fits together": one Mermaid chart, only when the pull request adds parts or changes how they connect. Use `flowchart TD`, at most about eight nodes, and short labels. Mark new nodes `:::added` and removed nodes `:::removed`. Show "Before" and "Now" charts only when the old flow is needed to understand the new one. Skip the chart for a simple change.
4. One section for each core part, contract first, then the code that uses it. Each section has one or two sentences, the diff, and the decisions placed next to the code that they shape. A decision has a closed card with "Why:" and "Trade-off:".
5. "Tests": the tests that the pull request adds, changes, or removes, grouped by file. Use the exact test names. Check each added or changed name with `git grep` at the head commit, and each removed name at the base commit. Add plain words only when the name does not say what the test proves. If the pull request has no tests for a core part, say so.
6. "Not shown": a closed list of the plumbing.

## Write

- Use short sentences in active voice and the words of the codebase. Explain why, not only what. Do not praise the change.
- Copy the page shell below to `${TMPDIR:-/tmp}/pr-tour/<owner>-<repo>-<number>.html`. Replace every capitalized placeholder. Keep only the components that the page uses, and delete the component comment.
- Put code in the `text/x-diff` and `text/x-mermaid` script tags without HTML escaping. Write `<\/script` for `</script` and `<\!--` for `<!--`; the shell restores them.

## Check And Show

1. Run `html_preview` with the file path and width 390. Read the console and look at the image.
2. Fix every `pr-tour:` error, a warning that the page is over budget, a chart that did not draw, and text that is cut off or hard to read.
3. Run `html_render` with the file path, the title `PR #<number> tour`, and the height `contentHeight`, at most 2000. Content after that height scrolls inside the frame.
4. In the reply, link the pull request and give the page path. Name each implicit decision, record that disagrees with the code, and defect, in one line each. Do not repeat the page.

When the user asks to cut, add, or explain something, edit the same file, check it, and show it again.
