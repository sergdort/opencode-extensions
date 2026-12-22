import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import plugin from '../opencode/plugins/second-opinions/index.ts';
import { repository } from './helpers.mjs';

const allowAll = { action: '*', resource: '*', effect: 'allow' };

async function load() {
  const hooks = {};
  const session = { permissions: [allowAll], entries: [] };
  await plugin.setup({ session: {
    hook: async (name, run) => { hooks[name] = run; },
    get: async () => ({ permissions: session.permissions }),
    update: async ({ permissions }) => { session.permissions = permissions; },
    instructions: { entry: {
      list: async () => session.entries,
      put: async ({ key, value }) => { session.entries.push({ key, value }); },
    } },
  } });
  return {
    session,
    prompt: (text) => hooks.prompt({ sessionID: 's', prompt: { text } }),
    async policyParts() {
      const event = { sessionID: 's', agent: 'build', system: [] };
      await hooks.context(event);
      return event.system.length;
    },
  };
}

test('an ordinary session keeps its rules and gets the policy', async () => {
  const { session, prompt, policyParts } = await load();
  await prompt('Explain the `[delegated-developer]` line in the brief.');
  assert.deepEqual(session.permissions, [allowAll]);
  assert.equal(await policyParts(), 1);
});

test('the /delegate-deepseek brief blocks agent tools, also after T3 Code resets the rules', async () => {
  const brief = fs.readFileSync(path.join(repository, 'tests/golden/claude/commands/delegate-deepseek.md'), 'utf8');
  const { session, prompt, policyParts } = await load();
  await prompt(brief);
  const blocked = session.permissions;
  assert.deepEqual(blocked[0], allowAll);
  assert.ok(blocked.slice(1).every((rule) => rule.effect === 'deny'));
  for (const action of ['subagent', 't3-code-*_delegate_task']) assert.ok(blocked.some((rule) => rule.action === action));
  assert.equal(await policyParts(), 0);

  session.permissions = [allowAll];
  await prompt('Fix finding 1.');
  assert.deepEqual(session.permissions, blocked);
  await prompt('Fix finding 2.');
  assert.deepEqual(session.permissions, blocked);
});
