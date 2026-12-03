# claude-agent-sdk-scheduler

Give Claude a calendar with the Claude Agent SDK. `query()` starts the Chronary MCP server (`@chronary/mcp`) over stdio, and Claude uses its tools to check availability, book a meeting and list tomorrow's events.

```text
$ npm start

> Check when I am free tomorrow between 13:00 and 17:00 UTC, book a 30-minute "Project sync" in the first free slot, then list everything on my calendar for tomorrow.

  → list_agents({})
  → list_calendars({"agent_id":"agt_xyz"})
  → get_availability({"agent_id":"agt_xyz","start":"2026-12-03T13:00:00Z","end":"2026-12-03T17:00:00Z","duration":"30m"})
  → create_event({"calendar_id":"cal_xyz","title":"Project sync","start_time":"2026-12-03T13:00:00Z","end_time":"2026-12-03T13:30:00Z"})
  → list_events({"calendar_id":"cal_xyz","start_after":"2026-12-03T00:00:00Z","start_before":"2026-12-04T00:00:00Z"})

Booked "Project sync" tomorrow from 13:00 to 13:30 UTC. Tomorrow you have one event: Project sync, 13:00–13:30 UTC.
```

Your IDs, times and wording will differ.

## What this demonstrates

- The `mcpServers` option of `query()`: one stdio entry runs `npx -y @chronary/mcp` with `CHRONARY_API_KEY` in its environment. No Chronary package to install in your project.
- `allowedTools: ['mcp__chronary__*']`: every Chronary tool runs without a permission prompt. Claude sees them as `mcp__chronary__<tool>`.
- `tools: []`: the agent gets none of the built-in tools (Bash, Read, Edit and the rest).
- `settingSources: []` and `strictMcpConfig: true`: the SDK ignores your Claude settings, plugins and their MCP servers, so the agent has only the calendar.
- `--tools` on the MCP server: expose only the five tools the task needs, out of 65. Remove the flag to expose all of them.

## Prerequisites

- Node.js ≥ 20 (the MCP server needs 18 or later; `npm start` uses Node's `--env-file`)
- A Chronary API key: sign up at [console.chronary.ai](https://console.chronary.ai)
- An agent with at least one calendar in that account. A new account has none: create them in the [console](https://console.chronary.ai), or run `npx @chronary/agent-init`, which signs up and creates an agent with a calendar. The example uses the first agent and its first calendar.
- An Anthropic API key from [platform.claude.com](https://platform.claude.com)

## Setup

```bash
cp .env.example .env
# fill in CHRONARY_API_KEY and ANTHROPIC_API_KEY

npm install
npm start
```

Pass your own request as the argument, for example `npm start -- "What is on my calendar on Friday?"`. Omit it to use the default request. To pick a model, add `model` to the `query()` options; without it the SDK uses its default.

## Files

- [`src/index.ts`](./src/index.ts): the whole agent, about 60 lines.
- [`.env.example`](./.env.example): required environment variables.

---

Last verified: 2026-12-02 (typecheck) against `@anthropic-ai/claude-agent-sdk@0.3.334` and `@chronary/mcp@1.8.6`.
