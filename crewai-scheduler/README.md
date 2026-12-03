# crewai-scheduler

A CrewAI crew with a calendar. One agent checks availability, books a meeting and lists tomorrow's events. Its tools are small functions that call the `chronary` Python SDK.

```text
$ python scheduler.py

> Check when I am free tomorrow between 13:00 and 17:00 UTC, book a 30-minute "Project sync" in the first free slot, then list everything on my calendar for tomorrow.

...CrewAI's step-by-step log: list_agents, list_calendars, get_availability, create_event, list_events...

Booked "Project sync" tomorrow from 13:00 to 13:30 UTC. Tomorrow you have one event: Project sync, 13:00–13:30 UTC.
```

Your IDs, times and wording will differ.

## What this demonstrates

- CrewAI custom tools with the `@tool` decorator. CrewAI builds each tool's input schema from the function's type hints and uses its docstring as the description.
- Five tools over the `chronary` SDK: `list_agents`, `list_calendars`, `get_availability`, `create_event`, `list_events`. They match the tool names in Chronary's MCP server and TypeScript toolkit.
- Errors go back to the model as text (`{"error": ..., "message": ...}`) instead of stopping the crew, so the agent can correct its input and retry.
- Adding a tool is one more function: copy the pattern for any other SDK call.

## Prerequisites

- Python 3.10 to 3.13 (CrewAI's supported range)
- A Chronary API key: sign up at [console.chronary.ai](https://console.chronary.ai)
- An agent with at least one calendar in that account. A new account has none: create them in the [console](https://console.chronary.ai), or run `npx @chronary/agent-init`, which signs up and creates an agent with a calendar. The example uses the first agent and its first calendar.
- An OpenAI API key (or set `llm=` on the agent to any provider CrewAI supports and set that provider's key)

## Setup

```bash
cp .env.example .env
# fill in CHRONARY_API_KEY and OPENAI_API_KEY

python -m venv .venv
. .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install chronary crewai python-dotenv
python scheduler.py
```

Pass your own request as arguments, for example `python scheduler.py "What is on my calendar on Friday?"`. Omit it to use the default request.

## Files

- [`scheduler.py`](./scheduler.py): the tools, the agent, the task and the crew.
- [`pyproject.toml`](./pyproject.toml): dependencies.
- [`.env.example`](./.env.example): required environment variables.

---

Last verified: 2026-12-02 (compile, ruff, and a start-up run up to the first model call) against `chronary==0.14.1` and `crewai==1.15.48`.
