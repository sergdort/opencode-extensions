Make one HTML page that tours a change for its author, and show it in this T3 Code thread so the user can read it on a phone. The user reviews the design, not the whole diff. Show the consequential implementation. Trust the plumbing and say what checked it. This is not a review: report a defect you find, but do not fix it here.

`{{ inputs.arguments }}`

## Boundaries

- Do not change the working tree, the index, branches, the pull request, or its comments. `git fetch` is allowed. Write only the page file.
- The page needs the T3 Code tools `html_preview` and `html_render`. If they are not available, write the page, give its path, and say that it shows only in T3 Code.
- Do not publish the page anywhere else unless the user asks.

## Find The Change

1. Take the scope from the arguments:
   - A pull request: `gh pr view <pr> --json number,title,url,body,baseRefName,headRefOid,additions,deletions,changedFiles,files,commits` and `gh pr diff <pr>`.
   - A whole stack: one tour over the combined diff, from the merge base of the bottom pull request with its base branch to the head of the top one. Read each pull request description.
   - A commit range: the diff and the commits of that range.
   - No argument: the work of the current branch since `git merge-base HEAD origin/<default-branch>`, after `git fetch origin`. It needs no pull request.
2. Read code at the head commit, not in the working tree: `git show <head>:<path>`. If the commit is missing, fetch it. Read enough of each changed file to explain it correctly. The tour does not include uncommitted changes: say so in the reply when the work has some.

## Find The Agreed Design And The Decisions

Read the sources in this order and keep the source of each decision:

1. This conversation: the agreed design, the delivery plan, council results, review findings, and the user's choices. Tag: `Conversation`.
2. The pull request description. Tag: `PR`.
3. Commit messages. Tag: `Commit`.
4. Design documents and decision records that the repository keeps. Tag: `Record`.
5. Code comments. Tag: `Comment`.

A choice that the code makes and no source states is `Implicit`. Then compare the code at the head commit with the agreed design: what is missing, added, or done differently. A choice was not discussed with the user when neither the conversation nor a recorded list of agreed decisions shows it. When you find no agreed design, say so; do not rebuild one from the code. Before you list an `Implicit` choice as a gap or a defect, try to disprove it: read the other side of the contract, such as the server or the reference implementation, and the current default branch.

## Select The Content

- Consequential: new or changed contracts (types, protocols, public functions, schemas, routes), rules that change behavior, changes to how data flows, and risky code.
- Always consequential, even at one line: saved data and stored formats, migrations, purchases and entitlements, deletion, concurrency, security, and public API that shipped clients use.
- Plumbing: call sites that pass a new argument, renames, moves, previews, fixtures, generated files, and strings. Do not show its code. Group it, and name what checked each group: a test, cross-review, or "not checked". Name a check only when you have evidence that it ran and covers the group.
- Budget: show at most about 150 changed lines in total, for one pull request or a whole stack. Fewer is better. Go over only for code that is always consequential.
- Show only the changed lines and the context that explains them. Cut the rest with a gap line or a comment such as `// ...`. Remove import lines, unchanged signatures that the reader does not need, and repeated code. Keep code lines short; the page is about 360px wide on a phone.

## Order The Page

1. Title and meta line.
2. TL;DR box. One "Before:" sentence and one "Now:" sentence, in plain words. Then "Look at": one to three links to the sections that need the user's attention, with the reason.
3. "Design changes": the differences from the agreed design, then the choices that nobody discussed with the user, each with a link to its code. Write "none" for an empty list. When you found no agreed design, say that in place of the differences. Put a record that disagrees with the code here: state what the record says and what the code does, and do not decide which one is correct.
4. "How it fits together": one Mermaid chart, only when the change adds parts or changes how they connect. Chart labels are small on a phone: use `flowchart TD`, few nodes, and short labels. Mark new nodes `:::added` and removed nodes `:::removed`. Show "Before" and "Now" charts only when the old flow is needed to understand the new one.
5. One section for each core part, contract first, then the code that uses it. Each section has one or two sentences, the diff, and the decisions placed next to the code that they shape. A decision has a closed card with "Why:" and "Trade-off:".
6. "Tests": the tests that the change adds, changes, or removes, grouped by file. Use the exact test names. Check each added or changed name with `git grep` at the head commit, and each removed name at the base commit. Add plain words only when the name does not say what the test proves. If a core part has no test, say so.
7. "Plumbing": the grouped list, visible, with what checked each group.

## Write

- Use short sentences in active voice and the words of the codebase. Explain why, not only what. Do not praise the change.
- Copy the page shell below to `${TMPDIR:-/tmp}/tour/<repo>-<scope>.html`, where the scope is the pull request number, `stack-<top number>`, or the branch name with `-` for `/`. Replace every capitalized placeholder. Keep only the components that the page uses, and delete the component comment.
- Put code in the `text/x-diff` and `text/x-mermaid` script tags without HTML escaping. Write `<\/script` for `</script` and `<\!--` for `<!--`; the shell restores them.

## Check And Show

1. Run `html_preview` with the file path at width 728 with `appearance` `light`, then at width 390 with `appearance` `dark`. Read the console and look at both images.
2. Fix every `tour:` error, a budget warning that the content does not justify, a chart that did not draw, and text that is cut off or hard to read.
3. Run `html_render` with the file path, the title `Tour: <scope>`, and the height `contentHeight` of the 390 preview, at most 2000. Content after that height scrolls inside the frame.
4. In the reply, give the absolute path of the HTML file and link each pull request. Name each design difference, undiscussed choice, and defect, in one line each. Do not repeat the page.

Open the page in Plannotator only when the user asks to annotate it: run `plannotator annotate <file.html> --gate --json` in the background, because it blocks until the user finishes.

When the user asks to cut, add, or explain something, edit the same file, check it, and show it again.
