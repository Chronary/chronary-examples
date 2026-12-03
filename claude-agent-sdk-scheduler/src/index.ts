/**
 * Claude Agent SDK + Chronary MCP server — book a meeting in one prompt.
 *
 * `query()` starts the `@chronary/mcp` server over stdio with your API key.
 * Claude then sees Chronary's calendar tools as `mcp__chronary__<tool>` and
 * chains them: find the calendar, check availability, create the event, list
 * tomorrow's events.
 */

import { query } from '@anthropic-ai/claude-agent-sdk';

const chronaryApiKey = process.env.CHRONARY_API_KEY;
if (!chronaryApiKey) throw new Error('CHRONARY_API_KEY is not set');
if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set');

// The same five tools every framework example uses. Drop `--tools` to expose all of them.
const CHRONARY_TOOLS = ['list_agents', 'list_calendars', 'get_availability', 'create_event', 'list_events'];

const today = new Date().toISOString().slice(0, 10);
const userPrompt =
  process.argv.slice(2).join(' ').trim() ||
  'Check when I am free tomorrow between 13:00 and 17:00 UTC, book a 30-minute "Project sync" in the first free slot, then list everything on my calendar for tomorrow.';

console.log(`> ${userPrompt}\n`);

for await (const message of query({
  prompt: userPrompt,
  options: {
    systemPrompt: `You are a calendar scheduling assistant. Today is ${today} (UTC). Use the Chronary tools to read and write calendar data. Use the first agent and its first calendar unless the user names one. Confirm what you did in plain English at the end.`,
    mcpServers: {
      chronary: {
        command: 'npx',
        args: ['-y', '@chronary/mcp', '--tools', CHRONARY_TOOLS.join(',')],
        env: { CHRONARY_API_KEY: chronaryApiKey },
      },
    },
    // No built-in tools (Bash, Read, Edit, ...).
    tools: [],
    // Don't load your Claude settings, plugins or their MCP servers: together
    // with `tools: []`, this agent only talks to the calendar.
    settingSources: [],
    strictMcpConfig: true,
    // Let every Chronary tool run without a permission prompt.
    allowedTools: ['mcp__chronary__*'],
    maxTurns: 10,
  },
})) {
  if (message.type === 'assistant') {
    for (const block of message.message.content) {
      if (block.type === 'tool_use') {
        console.log(`  → ${block.name.replace('mcp__chronary__', '')}(${JSON.stringify(block.input)})`);
      }
    }
  } else if (message.type === 'result') {
    if (message.subtype === 'success') {
      console.log(`\n${message.result}`);
    } else {
      console.error(`\nThe agent stopped: ${message.subtype}`);
      process.exitCode = 1;
    }
  }
}
