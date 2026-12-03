"""CrewAI + Chronary: a one-agent crew that books a meeting.

The crew's tools are plain functions that call the `chronary` Python SDK.
CrewAI reads each tool's name, type hints and docstring, so the model knows
what to pass. A failed call returns the error as text, so the agent can
read it and try again.
"""

from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from typing import Any

from chronary import APIError, Chronary
from crewai import Agent, Crew, Process, Task
from crewai.tools import tool
from dotenv import load_dotenv

load_dotenv()  # reads CHRONARY_API_KEY and OPENAI_API_KEY from .env

api_key = os.environ.get("CHRONARY_API_KEY")
if not api_key:
    raise SystemExit("CHRONARY_API_KEY is not set")
if not os.environ.get("OPENAI_API_KEY"):
    raise SystemExit("OPENAI_API_KEY is not set")

chronary = Chronary(api_key=api_key)


def _run(call: Any) -> str:
    """Run one SDK call and return JSON for the model, or the error as text."""
    try:
        return json.dumps(call(), default=str)
    except APIError as err:
        return json.dumps({"error": type(err).__name__, "message": err.message})


@tool("list_agents")
def list_agents() -> str:
    """List the agents in this Chronary organization (id, name, type)."""
    return _run(
        lambda: [
            {"id": a.id, "name": a.name, "type": a.type}
            for a in chronary.agents.list(limit=20).data
        ]
    )


@tool("list_calendars")
def list_calendars(agent_id: str) -> str:
    """List the calendars of one agent (id, name, timezone). agent_id starts with agt_."""
    return _run(
        lambda: [
            {"id": c.id, "name": c.name, "timezone": c.timezone}
            for c in chronary.agents.calendars.list(agent_id, limit=20).data
        ]
    )


@tool("get_availability")
def get_availability(agent_id: str, start: str, end: str, duration: str = "30m") -> str:
    """Find free slots for an agent between start and end (ISO 8601 with offset).

    duration is one of 15m, 30m, 45m, 1h, 2h. Check availability_state and
    warnings before trusting the slots.
    """
    return _run(
        lambda: chronary.availability.get(
            agent_id, start=start, end=end, duration=duration
        ).model_dump(mode="json")
    )


@tool("create_event")
def create_event(calendar_id: str, title: str, start_time: str, end_time: str) -> str:
    """Book an event on a calendar. Times are ISO 8601 with offset. calendar_id starts with cal_."""
    return _run(
        lambda: chronary.events.create(
            calendar_id, title=title, start_time=start_time, end_time=end_time
        ).model_dump(mode="json")
    )


@tool("list_events")
def list_events(calendar_id: str, start_after: str, start_before: str) -> str:
    """List the events on a calendar that start between start_after and start_before (ISO 8601)."""
    return _run(
        lambda: [
            {"id": e.id, "title": e.title, "start_time": e.start_time, "end_time": e.end_time}
            for e in chronary.events.list(
                calendar_id, start_after=start_after, start_before=start_before, limit=50
            ).data
        ]
    )


scheduler = Agent(
    role="Calendar scheduling assistant",
    goal="Read and write the user's Chronary calendar exactly as asked.",
    backstory=(
        "You manage calendars through the Chronary tools. Use the first agent and "
        "its first calendar unless the user names one. Today is {today} (UTC)."
    ),
    tools=[list_agents, list_calendars, get_availability, create_event, list_events],
    llm="openai/gpt-4o",
)

booking = Task(
    description="{request}",
    expected_output="A short plain-English summary of what you booked and tomorrow's events.",
    agent=scheduler,
)

crew = Crew(agents=[scheduler], tasks=[booking], process=Process.sequential)

request = " ".join(sys.argv[1:]).strip() or (
    "Check when I am free tomorrow between 13:00 and 17:00 UTC, book a 30-minute "
    '"Project sync" in the first free slot, then list everything on my calendar for tomorrow.'
)
print(f"> {request}\n")

result = crew.kickoff(
    inputs={"request": request, "today": datetime.now(timezone.utc).date().isoformat()}
)
print(f"\n{result.raw}")
