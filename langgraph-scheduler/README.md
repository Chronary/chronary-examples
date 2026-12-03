# langgraph-scheduler

A LangGraph agent with a calendar. It checks availability, books a meeting and lists tomorrow's events, using Chronary's tools from the toolkit's `/langchain` adapter.

One example covers both **LangChain** and **LangGraph**: the adapter returns standard LangChain `StructuredTool`s, and LangGraph takes them as they are.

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

- The toolkit's [LangChain adapter](https://docs.chronary.ai/frameworks/langchain/): `new ChronaryToolkit({ apiKey, tools }).getTools()` returns LangChain `StructuredTool`s.
- A two-node LangGraph `StateGraph`: an `agent` node that calls the model with the tools bound, and a prebuilt `ToolNode` that runs the tool calls. `toolsCondition` loops back to the model until it answers in text.
- Picking only the tools the task needs with the `tools` option (five here, out of 65).
- Prefer a prebuilt agent? Pass the same `tools` array to `createAgent` from the `langchain` package, which runs on LangGraph.

## Prerequisites

- Node.js ≥ 22
- A Chronary API key: sign up at [console.chronary.ai](https://console.chronary.ai)
- An agent with at least one calendar in that account. A new account has none: create them in the [console](https://console.chronary.ai), or run `npx @chronary/agent-init`, which signs up and creates an agent with a calendar. The example uses the first agent and its first calendar.
- An OpenAI API key (or swap `ChatOpenAI` for any LangChain chat model that supports tool calling)

## Setup

```bash
cp .env.example .env
# fill in CHRONARY_API_KEY and OPENAI_API_KEY

npm install
npm start
```

Pass your own request as the argument, for example `npm start -- "What is on my calendar on Friday?"`. Omit it to use the default request.

## Files

- [`src/index.ts`](./src/index.ts): the whole agent, about 60 lines.
- [`.env.example`](./.env.example): required environment variables.

---

Last verified: 2026-12-02 (typecheck, and a start-up run up to the first model call) against `@chronary/toolkit@1.8.3`, `@chronary/sdk@0.14.1`, `@langchain/langgraph@1.7.6`, `@langchain/core@1.5.1` and `@langchain/openai@1.8.6`.
