import { readFile } from "node:fs/promises"

// `/delegate-deepseek` puts this line in the brief. T3 Code always runs the `build` agent and allows
// every tool in the session rules, which win over agent rules. So an agent definition cannot block these tools.
const marker = /^\[delegated-developer\]$/m
const entryKey = "delegated-developer"
const entryValue = "Another agent delegated this work. Do it yourself; tools that start agents, sessions, or threads are blocked."

const denied = [
  "subagent",
  "opencode_session_create",
  "automation_create",
  "t3-code-*_delegate_task",
  "t3-code-*_create_threads",
  "t3-code-*_t3_thread_launch",
].map((action) => ({ action, resource: "*", effect: "deny" }))

export default {
  id: "second-opinions",
  async setup(ctx) {
    const policy = (await readFile(new URL("./policy.md", import.meta.url), "utf8")).trim()
    const agents = Array.isArray(ctx.options?.agents) ? ctx.options.agents : ["build"]

    // The entry is stored with the session, so the mark survives compaction and a restart.
    const isDelegated = async (sessionID) =>
      (await ctx.session.instructions.entry.list({ sessionID })).some((entry) => entry.key === entryKey)

    await ctx.session.hook("prompt", async ({ sessionID, prompt }) => {
      if (!(await isDelegated(sessionID))) {
        if (!marker.test(prompt.text)) return
        await ctx.session.instructions.entry.put({ sessionID, key: entryKey, value: entryValue })
      }
      // Repeat this for each prompt: T3 Code can replace the session rules between turns. The last match wins.
      const rules = (await ctx.session.get({ sessionID })).permissions ?? []
      const others = rules.filter((rule) => !denied.some((deny) => deny.action === rule.action && rule.effect === "deny"))
      await ctx.session.update({ sessionID, permissions: [...others, ...denied] })
    })

    await ctx.session.hook("context", async (event) => {
      if (!agents.includes(event.agent) || (await isDelegated(event.sessionID))) return
      event.system.push({ type: "text", text: policy })
    })
  },
}
