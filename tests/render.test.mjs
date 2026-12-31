import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import YAML from 'yaml';
import * as TOML from 'smol-toml';
import { render, validatePayload, frontmatter } from '../scripts/lib/render.mjs';
import { entries, mappings } from '../scripts/manifest.mjs';
import { readTree, writeTree, assertTree } from '../scripts/lib/files.mjs';
import { repository, fixture, put } from './helpers.mjs';

const skills = ['bro', 'council', 'delegate', 'handoff', 'review-work', 'show-program-design'];
const reviewers = ['sol-reviewer', 'astra-reviewer'];
const solReview = ['opencode/commands/sol-review.md', ...reviewers.map(n => `opencode/agents/${n}.md`)];
const expectedNames = [
  ...skills.map(n => `opencode/commands/${n}.md`),
  ...['developer', 'oracle', 'contrarian'].map(n => `opencode/agents/${n}.md`),
  ...skills.flatMap(n => [`codex/skills/${n}/SKILL.md`, `codex/skills/${n}/agents/openai.yaml`]),
  ...['developer', 'oracle', 'contrarian'].map(n => `codex/agents/${n}.toml`),
  ...skills.map(n => `claude/commands/${n}.md`),
  ...['developer', 'oracle'].map(n => `claude/agents/${n}.md`),
  ...solReview,
  'claude/second-opinions.md',
  'claude/commands/cross-review.md',
  'claude/commands/delegate-deepseek.md',
  'claude/commands/tour.md',
  'claude/rules/delivery.md',
  'claude/agents/fable-reviewer.md',
].sort();

test('complete native inventory, deterministic rendering and policy invariants', () => {
  const files = render(repository);
  assert.deepEqual(Object.keys(files).sort(), expectedNames);
  assert.deepEqual(render(repository), files);
  for (const skill of skills) {
    const key = `codex/skills/${skill}/agents/openai.yaml`;
    assert.equal(YAML.parse(files[key]).policy.allow_implicit_invocation, false);
    for (const broken of [undefined, 'policy: {}\n', 'policy:\n  allow_implicit_invocation: true\n']) {
      const changed = { ...files };
      if (broken === undefined) delete changed[key]; else changed[key] = broken;
      assert.throws(() => validatePayload(changed), /Manual-only policy/);
    }
  }
  {
    const role = TOML.parse(files['codex/agents/developer.toml']);
    assert.equal(role.name, 'developer');
    assert.match(role.developer_instructions, /task-owned local commits/);
    assert.match(role.developer_instructions, /protected worktree content and index entries/);
    assert.match(role.developer_instructions, /Work toward the agreed outcome through implementation and feedback/);
    assert.match(role.developer_instructions, /smallest credible checks/);
    assert.doesNotMatch(role.developer_instructions, /never stage or commit/i);
  }
  for (const workflow of ['opencode/commands/delegate.md', 'codex/skills/delegate/SKILL.md', 'claude/commands/delegate.md'].map(n => files[n])) {
    assert.match(workflow, /same Developer/);
    assert.match(workflow, /delegated claim alone is not proof/);
    assert.match(workflow, /trivial correction yourself/);
    assert.doesNotMatch(workflow, /Architect|plan\.md|\$decompose|Ticket:/);
  }
  assert.equal(frontmatter(files['opencode/commands/delegate.md']).agent, undefined);
  for (const [harness, name, next] of [['opencode', 'opencode/commands/show-program-design.md', '/delegate'], ['codex', 'codex/skills/show-program-design/SKILL.md', '$delegate'], ['claude', 'claude/commands/show-program-design.md', '/delegate']]) {
    assert.match(files[name], /Load `show-me`/);
    assert.match(files[name], /do not implement product changes or dispatch Developers/);
    assert.ok(files[name].includes(`\`${next}\``), harness);
    assert.doesNotMatch(files[name], /Architect|plan\.md/);
  }
  // Only Claude Code continues from the design on the user's "go"; the others wait for a request.
  assert.match(files['claude/commands/show-program-design.md'], /End the design with the delivery plan/);
  assert.doesNotMatch(files['claude/commands/show-program-design.md'], /either directly or with `\/delegate`/);
  for (const name of ['opencode/commands/show-program-design.md', 'codex/skills/show-program-design/SKILL.md']) {
    assert.match(files[name], /only when the user asks for it/);
    assert.doesNotMatch(files[name], /delivery plan/);
  }
  assert.match(files['claude/rules/delivery.md'], /^## Delivery\n/);
  assert.match(files['claude/rules/delivery.md'], /If another agent gave you a brief, ignore this file/);
  assert.equal(frontmatter(files['opencode/commands/show-program-design.md']).agent, undefined);
  assert.match(files['codex/skills/delegate/SKILL.md'], /leave Plan mode/);
  assert.match(files['codex/skills/delegate/SKILL.md'], /Dispatch `developer`/);
  assert.match(files['codex/skills/review-work/SKILL.md'], /installed `oracle`/);
  for (const name of ['opencode/agents/oracle.md', 'opencode/agents/contrarian.md']) {
    assert.match(files[name], /No findings is a valid outcome/);
  }
  for (const text of Object.values(files)) assert.doesNotMatch(text, /decision-brief\.md|\$architect|\/start-work/);
  const claudeAgents = Object.fromEntries(['developer', 'oracle', 'fable-reviewer']
    .map(n => [n, frontmatter(files[`claude/agents/${n}.md`])]));
  for (const [name, meta] of Object.entries(claudeAgents)) {
    assert.equal(meta.name, name);
    assert.equal(meta.tools, undefined, name);
  }
  for (const tool of ['Agent', 'Workflow', 'mcp__t3-code__delegate_task', 'mcp__t3-code__create_threads', 'mcp__t3-code__t3_thread_launch']) {
    assert.ok(claudeAgents.developer.disallowedTools.split(', ').includes(tool), tool);
  }
  // Only the design command and the commands of the delivery steps may start without the user typing them.
  assert.deepEqual(Object.keys(files).filter(n => n.startsWith('claude/commands/')
    && frontmatter(files[n])['disable-model-invocation'] !== true).sort(),
  ['claude/commands/cross-review.md', 'claude/commands/delegate-deepseek.md', 'claude/commands/delegate.md', 'claude/commands/show-program-design.md', 'claude/commands/tour.md']);
  assert.deepEqual(Object.fromEntries(Object.entries(claudeAgents).map(([n, m]) => [n, [m.model, m.effort]])), {
    'developer': ['claude-sonnet-5-6', 'high'],
    'oracle': ['claude-fable-5-2', 'high'],
    'fable-reviewer': ['claude-fable-5-2', 'high'],
  });
  for (const name of ['opencode/commands/sol-review.md']) {
    assert.match(files[name], /Dispatch `sol-reviewer` and `astra-reviewer` in parallel/);
    assert.match(files[name], /Two rounds in total/);
    assert.match(files[name], /Do not substitute another agent, another model/);
    assert.match(files[name], /Do not commit or push/);
  }
  assert.equal(frontmatter(files['opencode/commands/sol-review.md']).agent, undefined);
  {
    const text = files['claude/commands/delegate-deepseek.md'];
    assert.match(text, /Do not start subagents, child tasks, or new threads/);
    assert.match(text, /delegated claim alone is not proof/);
    assert.match(text, /model `opencode-go\/deepseek-v4\.1-flash`, and options `\{ "variant": "high" \}`/);
    assert.match(text, /Set `role` to `implementation`/);
    assert.match(text, /You are the Developer/);
    assert.match(text, /same child thread with `t3_thread_send`/);
    assert.match(text, /Do not substitute another provider, model, level, the `developer` subagent/);
    assert.match(text, /You are Contrarian/);
  }
  const cross = files['claude/commands/cross-review.md'];
  assert.match(cross, /`fable-reviewer`: dispatch it with the brief/);
  assert.match(cross, /model `gpt-6.3-astra`, and options `\{ "reasoningEffort": "xhigh" \}`/);
  assert.match(cross, /You are Astra Reviewer/);
  assert.match(cross, /\nA1 \[blocker\|should\|nit\]/);
  assert.match(cross, /Run `fable-reviewer` alone/);
  assert.match(cross, /Do not start Astra Reviewer again/);
  assert.match(cross, /Do not substitute another provider, model, level/);
  assert.match(cross, /Do not commit or push/);
  {
    const tour = files['claude/commands/tour.md'];
    assert.match(tour, /Do not change the working tree, the index, branches, the pull request/);
    assert.match(tour, /at most about 150 changed lines/);
    assert.match(tour, /Always consequential, even at one line: saved data/);
    assert.match(tour, /```html\n<!doctype html>[\s\S]*<\/html>\n```\n$/);
    assert.match(tour, /mermaid@\d+\.\d+\.\d+\/dist\/mermaid\.min\.js/);
    // Claude Code replaces $0, $1, ... in command bodies with arguments.
    assert.doesNotMatch(tour, /\$\d/);
  }
  {
    const text = files['claude/agents/fable-reviewer.md'];
    assert.match(text, /You are Fable Reviewer/);
    assert.match(text, /\nF1 \[blocker\|should\|nit\]/);
  }
  for (const [name, prefix] of [['sol-reviewer', 'S'], ['astra-reviewer', 'A']]) {
    for (const harness of ['opencode']) {
      const text = files[`${harness}/agents/${name}.md`];
      assert.match(text, /VERDICT: APPROVE or CHANGES/);
      assert.match(text, new RegExp(`\\n${prefix}1 \\[blocker\\|should\\|nit\\]`));
    }
  }
  for (const name of Object.keys(files).filter(n => n.startsWith('opencode/agents/'))) {
    assert.equal(frontmatter(files[name]).permission, undefined, name);
  }
  for (const name of Object.keys(files).filter(n => n.startsWith('claude/commands/'))) {
    assert.equal(frontmatter(files[name]).agent, undefined, name);
    assert.doesNotMatch(files[name].split('\n---\n')[0], /\n  /, `single-line frontmatter: ${name}`);
  }
  for (const name of ['opencode/commands/council.md', 'codex/skills/council/SKILL.md', 'claude/commands/council.md']) {
    assert.match(files[name], /`oracle` and `contrarian` in parallel with the same brief/);
    assert.match(files[name], /Do not substitute another role or model/);
    assert.match(files[name], /One round by default/);
  }
  for (const name of ['claude/commands/council.md', 'claude/commands/delegate.md',
    'claude/commands/delegate-deepseek.md', 'claude/commands/show-program-design.md', 'claude/second-opinions.md']) {
    assert.match(files[name], /`contrarian` is not a subagent/);
    assert.match(files[name], /model `gpt-6.3-astra`, and options `\{ "reasoningEffort": "xhigh" \}`/);
    assert.match(files[name], /You are Contrarian/);
    assert.match(files[name], /Do not substitute another provider, model, level/);
  }
  assert.match(files['claude/second-opinions.md'], /^## Second opinions/);
  assert.match(files['claude/commands/delegate.md'], /leave plan mode/);
  assert.match(files['claude/commands/delegate.md'], /Dispatch `developer`/);
  for (const text of Object.values(files)) assert.doesNotMatch(text, /developer[-_]luna|bounded Developer/);
  assert.match(files['claude/commands/review-work.md'], /installed `oracle`/);
  assert.match(files['claude/commands/review-work.md'], /Plan argument: `\$1`/);
  const example = JSON.parse(fs.readFileSync(path.join(repository, 'opencode/agents/architect/opencode.architect.example.json'), 'utf8'));
  assert.equal(example.agent.architect, undefined);
  assert.equal(example.instructions, undefined);
  assert.ok(example.agent.developer.model);
});

test('golden files match complete payload; tests never update fixtures', t => {
  const before = readTree(path.join(repository, 'tests/golden'));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-golden-'));
  t.after(() => fs.rmSync(temp, { recursive: true }));
  const output = render(repository);
  writeTree(temp, output);
  try { assertTree(readTree(temp), before); }
  catch (error) {
    const diff = spawnSync('git', ['diff', '--no-index', '--', path.join(repository, 'tests/golden'), temp], { encoding: 'utf8' });
    assert.fail(`${error.message}\n${diff.stdout}\nReview changes, then run npm run snapshots:update explicitly.`);
  }
  assert.deepEqual(readTree(path.join(repository, 'tests/golden')), before);
  assert.throws(() => assertTree({ ...output, unexpected: 'extra' }, before), /differs/);
  const missing = { ...output }; delete missing[expectedNames[0]];
  assert.throws(() => assertTree(missing, before), /differs/);
  assert.throws(() => assertTree({ ...output, [expectedNames[0]]: 'changed' }, before), /differs/);
});

test('missing inputs, unknown values, missing mappings and unsafe outputs fail', t => {
  const { root } = fixture(t);
  const source = path.join(root, 'canonical/utilities/bro.md');
  const body = fs.readFileSync(source, 'utf8');
  fs.unlinkSync(source);
  assert.throws(() => render(root), /bro.md/);
  put(source, body + '\n{{ unknown_required_value }}\n');
  assert.throws(() => render(root), /undefined|null/);
  put(source, body);
  const config = structuredClone(mappings); delete config.codex.commands.delegate;
  assert.throws(() => render(root, entries, config), /Missing native mapping/);
  const bad = structuredClone(entries); bad[0].output = '../escape';
  assert.throws(() => render(root, bad), /Unsafe relative file/);
  assert.throws(() => render(root, [...entries, entries[0]]), /Duplicate output/);
});

test('TOML body round trips and literal Markdown data is not recursively rendered', t => {
  const { root } = fixture(t);
  const literal = 'Quotes: """ and \'\'\'; slashes: \\; dollars: $& $$; braces: {{ literal }}; Unicode: cafe\u0301';
  put(path.join(root, 'templates/literal.njk'), '{{ text }}');
  const files = render(root, [{ harness: 'codex', output: 'codex/agents/literal.toml', template: 'templates/literal.njk',
    format: 'toml', metadata: { name: 'literal', description: 'test' }, context: { text: literal } }]);
  assert.equal(TOML.parse(files['codex/agents/literal.toml']).developer_instructions, literal + '\n');
});
