---
description: "Make a phone-readable HTML tour of a pull request, a stack, or a branch for a design review: design changes, core diffs, decisions with their sources, tests, and what checked the plumbing; shown through T3 Code"
argument-hint: "[pr-or-stack-or-range] [notes]"
disable-model-invocation: true
---
## Claude Code Invocation And Tools

Treat the text supplied with the command as its arguments. Delegate, show-program-design, and council treat their arguments as notes on the work. Review accepts a plan path or directory and an optional Git range. Cross-review accepts an optional Git base or range, followed by notes. Tour accepts an optional pull request number or URL, stack, or Git range, followed by notes. Ask if the supplied input cannot be assigned unambiguously; reject unexpected extra inputs.

Use the installed `developer` and `oracle` subagents when their stated purpose fits. `contrarian` is a T3 Code child task; commands that consult it say how to start it. Use `fable-reviewer` only for `/cross-review`, or when the user asks for a Fable review. Independent review is optional and based on uncertainty and impact, unless the user's instructions require it for a step. Use the built-in `Explore` subagent for discovery. Dispatch subagents with the `Agent` tool. Resume the same agent for corrections when the session supports it, for example with a follow-up message to its agent ID; otherwise start a fresh Developer with the current diff and the open findings. Follow current tool schemas, not remembered parameter names. A missing or unreachable subagent blocks only the dispatch that needs it: report it and do not substitute another role.

Subagents have full tool access; their prompts, not permissions, set Git boundaries. Repository and explicit user restrictions remain authoritative. You may start `/show-program-design`, `/delegate`, `/delegate-deepseek`, and `/cross-review` yourself when the user's instructions route work to them. Do not automatically invoke any other workflow command; ask the user to invoke it.

Make one HTML page that tours a change for its author, and show it in this T3 Code thread so the user can read it on a phone. The user reviews the design, not the whole diff. Show the consequential implementation. Trust the plumbing and say what checked it. This is not a review: report a defect you find, but do not fix it here.

`$ARGUMENTS`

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

## Page Shell

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>PR_TITLE</title>
<style>
  body { margin: 0; font: 15px/1.55 var(--font-sans, system-ui, sans-serif); color: var(--foreground, CanvasText); }
  main { max-width: 760px; margin: 0 auto; }
  a { color: var(--info-foreground, LinkText); }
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
  .diff-line .n { text-align: right; padding-right: .35em; color: var(--muted-foreground, GrayText); user-select: none; }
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
  #design ul, #plumbing ul { padding-left: 1.1rem; }
  #design li, #plumbing li { margin: .2rem 0; }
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
  - Meta line: link each pull request of a stack. Without a pull request, write OWNER/REPO and the branch name.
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

  <section id="design">
    <h2>Design changes</h2>
    <p class="kicker">Different from the agreed design</p>
    <ul>
      <li><a href="#SECTION_ID">...</a> ...</li>
    </ul>
    <p class="kicker">Not discussed with you</p>
    <ul>
      <li><a href="#SECTION_ID">...</a> ...</li>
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

  <section id="plumbing">
    <h2>Plumbing, and what checked it</h2>
    <ul>
      <li>GROUP: TEST_NAME, cross-review, or not checked.</li>
    </ul>
  </section>
</main>
<script defer src="https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.min.js"></script>
<script type="module">
  const unescape = text => text.replace(/<\\(?=\/script|!--)/gi, '<');
  let shown = 0;
  for (const figure of document.querySelectorAll('figure.diff')) {
    const source = figure.querySelector('script[type="text/x-diff"]');
    if (!source) { console.error('tour: diff without source', figure.dataset.path); continue; }
    const first = (figure.dataset.line ?? '').trim();
    if (!/^[1-9]\d*$/.test(first)) console.error('tour: bad data-line', figure.dataset.path, first);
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
        else console.error('tour: gap needs "@@ <head line> text"', figure.dataset.path, raw);
        row.className = 'diff-line gap';
        cell('n', ''); cell('m', '\u22ee'); cell('c', text);
      } else {
        const mark = raw[0] ?? ' ';
        if (!'+- '.includes(mark)) console.error('tour: line needs +, -, or space', figure.dataset.path, raw);
        row.className = 'diff-line' + (mark === '+' ? ' add' : mark === '-' ? ' del' : '');
        cell('n', mark === '-' ? '' : String(line++));
        cell('m', mark === ' ' ? '' : mark);
        cell('c', raw.slice(1));
        if (mark !== ' ') shown++;
      }
      body.append(row);
    }
    source.replaceWith(caption, body);
  }
  const total = (document.querySelector('main')?.dataset.changed ?? '').trim();
  if (/^[1-9]\d*$/.test(total)) {
    const changed = Number(total);
    const budget = document.querySelector('.budget');
    if (budget) budget.textContent = `shows ${shown} of ${changed.toLocaleString('en')} changed lines`;
    console.log(`tour: shown ${shown} of ${changed}`);
    if (shown > 150) console.warn('tour: over the 150-line budget');
  } else {
    console.error('tour: bad data-changed', total);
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
    const sources = charts.map(chart => chart.textContent);
    let drawn;
    const draw = async () => {
      const bg = hex('--background', 'Canvas');
      const dark = parseInt(bg.slice(1, 3), 16) + parseInt(bg.slice(3, 5), 16) + parseInt(bg.slice(5, 7), 16) < 384;
      const ok = hex('--success', '#2f9e44');
      const bad = hex('--destructive', '#e03131');
      const themeVariables = {
        darkMode: dark,
        background: bg,
        fontFamily: getComputedStyle(document.body).fontFamily,
        fontSize: '13px',
        primaryColor: hex('--card', dark ? '#1e1e1e' : '#f6f6f6'),
        primaryTextColor: hex('--foreground', dark ? '#eeeeee' : '#222222'),
        primaryBorderColor: hex('--muted-foreground', '#888888'),
        secondaryColor: hex('--secondary', dark ? '#2a2a2a' : '#eeeeee'),
        tertiaryColor: hex('--muted', dark ? '#252525' : '#f2f2f2'),
        lineColor: hex('--muted-foreground', '#888888'),
        textColor: hex('--foreground', dark ? '#eeeeee' : '#222222'),
        edgeLabelBackground: bg,
      };
      const colors = JSON.stringify([themeVariables, ok, bad]);
      if (colors === drawn) return;
      drawn = colors;
      try {
        const mermaid = window.mermaid;
        if (!mermaid) throw new Error('the Mermaid script did not load');
        charts.forEach((chart, index) => {
          const flowchart = /^\s*(flowchart|graph)\b/.test(sources[index]);
          chart.removeAttribute('data-processed');
          chart.textContent = sources[index] + (flowchart
            ? `\nclassDef added stroke:${ok},stroke-width:2px\nclassDef removed stroke:${bad},stroke-dasharray:4 3` : '');
        });
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', flowchart: { useMaxWidth: true }, themeVariables });
        await mermaid.run({ nodes: charts });
        console.log(`tour: drew ${charts.length} charts`);
      } catch (error) {
        console.error('tour: mermaid failed', error?.str ?? error?.message ?? String(error));
      }
    };
    // Mermaid writes fixed colors into the SVG, so draw again when T3 Code or the system changes the theme.
    let queue = draw();
    const redraw = () => { queue = queue.then(draw); };
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
    const theme = document.getElementById('t3-theme');
    if (theme) new MutationObserver(redraw).observe(theme, { childList: true });
  }
</script>
</body>
</html>
```
