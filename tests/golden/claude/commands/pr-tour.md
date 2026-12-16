---
description: "Make a phone-readable HTML tour of a pull request: TL;DR, core diffs, decisions with their sources, tests, and a Mermaid chart where it helps; shown through T3 Code"
argument-hint: "[pr-number-or-url] [notes]"
disable-model-invocation: true
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Sol-review and cross-review accept an optional Git base or range, followed by notes. Pr-tour accepts an optional pull request number or URL, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task on Gemini 4 Neon, not a subagent; commands that consult it say how to start it. Use `sol-reviewer` and `astra-reviewer` only for `/sol-review`, and `fable-reviewer` only for `/cross-review`, or when the user asks for a Sol, Astra, or Fable review. Independent review is optional and based on uncertainty and impact. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role. `sol-reviewer` and `astra-reviewer` use GPT models and need Claude Code to run through CLIProxyAPI.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. Do not automatically invoke the next workflow command; ask the user to invoke it.

Make one HTML page that tours a pull request for its author, and show it in this T3 Code thread so the user can read it on a phone. The page puts the core contracts, behavior, and decisions first, and sums up the plumbing in one list. It is not a review: report a defect you find, but do not fix it here.

`$ARGUMENTS`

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

## Page Shell

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PR_TITLE</title>
<style>
  body { margin: 0; font: 15px/1.55 var(--font-sans, system-ui, sans-serif); color: var(--foreground, CanvasText); }
  main { max-width: 760px; margin: 0 auto; }
  a { color: var(--primary, LinkText); }
  h1 { font-size: 1.25rem; line-height: 1.3; margin: 0 0 .25rem; }
  h2 { font-size: 1.05rem; line-height: 1.35; margin: 1.75rem 0 .5rem; padding-top: 1rem; border-top: 1px solid var(--border, #8884); }
  h3 { font-size: .95rem; margin: 1.25rem 0 .25rem; }
  p { margin: .5rem 0; }
  code { font-family: var(--font-mono, ui-monospace, monospace); font-size: .85em; background: var(--code-background, #8882); padding: 0 .25em; border-radius: 4px; overflow-wrap: anywhere; }
  .meta { color: var(--muted-foreground, GrayText); font-size: .8rem; margin: 0 0 1rem; }
  .meta a { color: inherit; }
  .meta code { background: none; padding: 0; }
  .box { background: var(--card, #8881); border: 1px solid var(--border, #8884); border-radius: var(--radius, 8px); padding: 16px; }
  .tldr ul { margin: .25rem 0 0; padding-left: 1.1rem; }
  .tldr li { margin: .2rem 0; }
  .kicker { font-size: .7rem; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--muted-foreground, GrayText); margin: .75rem 0 0; }
  .lede b { font-weight: 600; }

  figure.diff { margin: .75rem 0; border: 1px solid var(--border, #8884); border-radius: var(--radius, 8px); overflow: hidden; }
  figure.diff figcaption { font: 12px/1.4 var(--font-mono, monospace); padding: 6px 10px; color: var(--muted-foreground, GrayText); background: var(--secondary, #8881); border-bottom: 1px solid var(--border, #8884); overflow-wrap: anywhere; }
  .diff-body { font: 12px/1.45 var(--font-mono, monospace); background: var(--code-background, #8881); padding: 4px 0; }
  .diff-line { display: grid; grid-template-columns: 2.8em 1.3em 1fr; }
  .diff-line .n { text-align: right; padding-right: .35em; color: var(--muted-foreground, GrayText); opacity: .7; user-select: none; }
  .diff-line .m { text-align: center; color: var(--muted-foreground, GrayText); user-select: none; }
  .diff-line .c { white-space: pre-wrap; overflow-wrap: anywhere; padding-right: 10px; }
  .diff-line.add { background: color-mix(in srgb, var(--success, #2f9e44) 16%, transparent); }
  .diff-line.del { background: color-mix(in srgb, var(--destructive, #e03131) 16%, transparent); }
  .diff-line.gap { margin: 2px 0; background: var(--secondary, #8881); }
  .diff-line.gap .c { color: var(--muted-foreground, GrayText); font-style: italic; }

  details { margin: .6rem 0; border: 1px solid var(--border, #8884); border-radius: var(--radius, 8px); }
  details > summary { cursor: pointer; padding: 8px 12px; font-weight: 600; font-size: .9rem; list-style-position: inside; }
  details > :not(summary) { margin-left: 12px; margin-right: 12px; }
  details[open] > :last-child { margin-bottom: 12px; }
  .tag { display: inline-block; font-size: .65rem; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; border: 1px solid var(--border, #8884); border-radius: 999px; padding: 0 .55em; margin-right: .35em; vertical-align: .1em; color: var(--muted-foreground, GrayText); }
  .tag.implicit { color: var(--warning, #f08c00); border-color: currentColor; }

  aside.callout { margin: .75rem 0; padding: 10px 12px; border-left: 3px solid var(--warning, #f08c00); background: var(--warning-surface, #f08c0014); border-radius: 0 var(--radius, 8px) var(--radius, 8px) 0; }
  aside.callout p { margin: .25rem 0; }

  figure.chart { margin: .75rem 0; }
  figure.chart figcaption { font-size: .75rem; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--muted-foreground, GrayText); margin-bottom: .25rem; }
  pre.mermaid { margin: 0; text-align: center; background: none; font-size: 12px; white-space: pre-wrap; }
  pre.mermaid svg { max-width: 100%; height: auto; }

  .tests p.path { font: 12px/1.4 var(--font-mono, monospace); color: var(--muted-foreground, GrayText); margin: .75rem 0 .25rem; overflow-wrap: anywhere; }
  ul.tests { list-style: none; margin: 0; padding: 0; }
  ul.tests li { position: relative; padding: .15rem 0 .15rem 1.4rem; }
  ul.tests li::before { position: absolute; left: .2rem; font: 600 13px/1.6 var(--font-mono, monospace); }
  ul.tests li[data-change="added"]::before { content: "+"; color: var(--success, #2f9e44); }
  ul.tests li[data-change="modified"]::before { content: "~"; color: var(--warning, #f08c00); }
  ul.tests li[data-change="removed"]::before { content: "-"; color: var(--destructive, #e03131); }
  ul.tests li[data-change="removed"] code { text-decoration: line-through; }
  details.skipped ul { padding-left: 1.1rem; }
</style>
</head>
<body>
<!--
  Components. Copy only the ones the page needs; delete every example.
  - Diff: <figure class="diff" data-path="src/a.ts" data-line="42"> holds one <script type="text/x-diff">.
    data-line is the head line number of the first line that is not "-". Each line starts with
    "+", "-", or a space. A line "@@ 120 text" is a gap: it shows the text and the next line is head line 120.
    In diff and chart sources, write "<\/script" for "</script" and "<\!--" for "<!--".
    Shorten inside code with the language's comment, such as "// ...".
  - Chart: <figure class="chart"><figcaption>Now</figcaption><script type="text/x-mermaid">flowchart TD ...</script></figure>.
    In flowcharts, mark nodes with ":::added" or ":::removed"; the page defines both classes.
  - Decision: <details class="decision"><summary><span class="tag">SOURCE</span>Title</summary> ... </details>.
    SOURCE is Conversation, PR, Commit, Record, or Comment. Use <span class="tag implicit">Implicit</span> when no source states it.
  - Callout: <aside class="callout"><p>...</p></aside> for a record that disagrees with the code, or a risk.
  - Tests: <p class="path">path</p><ul class="tests"><li data-change="added|modified|removed"><code>name</code> plain words</li></ul>.
-->
<main data-changed="ADDITIONS_PLUS_DELETIONS">
  <h1>PR_TITLE</h1>
  <p class="meta"><a href="PR_URL">OWNER/REPO#NUMBER</a> &middot; +ADDITIONS &minus;DELETIONS in FILES files &middot; head <code>SHORT_SHA</code> &middot; <span class="budget"></span></p>

  <section class="box tldr" id="tldr">
    <p class="lede"><b>Before:</b> ... <b>Now:</b> ...</p>
    <p class="kicker">Look at</p>
    <ul>
      <li><a href="#SECTION_ID">...</a></li>
    </ul>
  </section>

  <section id="flow">
    <h2>How it fits together</h2>
    <figure class="chart"><figcaption>Now</figcaption><script type="text/x-mermaid">flowchart TD
  A[Caller] --> B[New part]:::added
</script></figure>
  </section>

  <section id="SECTION_ID">
    <h2>SECTION_TITLE</h2>
    <p class="note">...</p>
    <figure class="diff" data-path="PATH" data-line="1"><script type="text/x-diff">
 context line
-old line
+new line
@@ 40 three call sites pass the new argument
+another new line
</script></figure>
    <details class="decision"><summary><span class="tag">Conversation</span>DECISION_TITLE</summary>
      <p><b>Why:</b> ...</p>
      <p><b>Trade-off:</b> ...</p>
    </details>
  </section>

  <section class="tests" id="tests">
    <h2>Tests</h2>
    <p class="path">PATH</p>
    <ul class="tests">
      <li data-change="added"><code>TEST_NAME</code> ...</li>
    </ul>
  </section>

  <section id="skipped">
    <details class="skipped"><summary>Not shown: N files</summary>
      <ul><li>...</li></ul>
    </details>
  </section>
</main>
<script defer src="https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.min.js"></script>
<script type="module">
  const unescape = text => text.replace(/<\\(?=\/script|!--)/gi, '<');
  let shown = 0;
  for (const figure of document.querySelectorAll('figure.diff')) {
    const source = figure.querySelector('script[type="text/x-diff"]');
    if (!source) { console.error('pr-tour: diff without source', figure.dataset.path); continue; }
    const first = (figure.dataset.line ?? '').trim();
    if (!/^[1-9]\d*$/.test(first)) console.error('pr-tour: bad data-line', figure.dataset.path, first);
    let line = Number(first);
    const caption = document.createElement('figcaption');
    caption.textContent = `${figure.dataset.path}:${line}`;
    const body = document.createElement('div');
    body.className = 'diff-body';
    const rows = unescape(source.textContent).replace(/^\n/, '').replace(/\n\s*$/, '').split('\n');
    for (const raw of rows) {
      const row = document.createElement('div');
      const cell = (cls, text) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; row.append(s); };
      if (raw.startsWith('@@')) {
        const [, start, text = ''] = raw.match(/^@@\s+([1-9]\d*)(?:\s+(.*))?$/) ?? [];
        if (start) line = Number(start);
        else console.error('pr-tour: gap needs "@@ <head line> text"', figure.dataset.path, raw);
        row.className = 'diff-line gap';
        cell('n', ''); cell('m', '\u22ee'); cell('c', text);
      } else {
        const mark = raw[0] ?? ' ';
        if (!'+- '.includes(mark)) console.error('pr-tour: line needs +, -, or space', figure.dataset.path, raw);
        row.className = 'diff-line' + (mark === '+' ? ' add' : mark === '-' ? ' del' : '');
        cell('n', mark === '-' ? '' : String(line++));
        cell('m', mark === ' ' ? '' : mark);
        cell('c', raw.slice(1));
        shown++;
      }
      body.append(row);
    }
    source.replaceWith(caption, body);
  }
  shown += document.querySelectorAll('ul.tests li').length;
  const total = (document.querySelector('main')?.dataset.changed ?? '').trim();
  if (/^[1-9]\d*$/.test(total)) {
    const changed = Number(total);
    const percent = Math.round(shown / changed * 1000) / 10;
    const budget = document.querySelector('.budget');
    if (budget) budget.textContent = `shows ${shown} of ${changed.toLocaleString('en')} changed lines (${percent}%)`;
    console.log(`pr-tour: shown ${shown} of ${changed} (${percent}%)`);
    if (changed >= 100 && shown * 5 > changed) console.warn('pr-tour: over the 20% budget');
  } else {
    console.error('pr-tour: bad data-changed', total);
  }

  const charts = [...document.querySelectorAll('script[type="text/x-mermaid"]')].map(source => {
    const chart = document.createElement('pre');
    chart.className = 'mermaid';
    chart.textContent = unescape(source.textContent).trim();
    source.replaceWith(chart);
    return chart;
  });
  if (charts.length) {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const hex = (variable, fallback) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${variable}, ${fallback})`;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = fallback;
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
    };
    const bg = hex('--background', '#ffffff');
    const dark = parseInt(bg.slice(1, 3), 16) + parseInt(bg.slice(3, 5), 16) + parseInt(bg.slice(5, 7), 16) < 384;
    const ok = hex('--success', '#2f9e44');
    const bad = hex('--destructive', '#e03131');
    for (const chart of charts) {
      if (/^\s*(flowchart|graph)\b/.test(chart.textContent)) {
        chart.textContent += `\nclassDef added stroke:${ok},stroke-width:2px\nclassDef removed stroke:${bad},stroke-dasharray:4 3`;
      }
    }
    try {
      const mermaid = window.mermaid;
      if (!mermaid) throw new Error('the Mermaid script did not load');
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        flowchart: { useMaxWidth: true },
        themeVariables: {
          darkMode: dark,
          background: bg,
          fontFamily: getComputedStyle(document.body).fontFamily,
          fontSize: '13px',
          primaryColor: hex('--card', dark ? '#1e1e1e' : '#f6f6f6'),
          primaryTextColor: hex('--foreground', dark ? '#eeeeee' : '#222222'),
          primaryBorderColor: hex('--border', '#888888'),
          secondaryColor: hex('--secondary', dark ? '#2a2a2a' : '#eeeeee'),
          tertiaryColor: hex('--muted', dark ? '#252525' : '#f2f2f2'),
          lineColor: hex('--muted-foreground', '#888888'),
          textColor: hex('--foreground', dark ? '#eeeeee' : '#222222'),
          edgeLabelBackground: bg,
        },
      });
      await mermaid.run({ nodes: charts });
      console.log(`pr-tour: drew ${charts.length} charts`);
    } catch (error) {
      console.error('pr-tour: mermaid failed', error?.str ?? error?.message ?? String(error));
    }
  }
</script>
</body>
</html>
```
