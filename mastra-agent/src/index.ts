/**
 * Mastra + Chronary toolkit — a scheduling agent in one file.
 *
 * The toolkit's `/mastra` adapter returns Chronary's calendar tools as a
 * record of Mastra tools. Pass it to `new Agent({ tools })` and Mastra runs
 * the tool calls until the model answers in text.
 */

import { Agent } from '@mastra/core/agent';
import { ChronaryToolkit } from '@chronary/toolkit/mastra';

const chronaryApiKey = process.env.CHRONARY_API_KEY;
if (!chronaryApiKey) throw new Error('CHRONARY_API_KEY is not set');
if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set');

// The same five tools every framework example uses. Drop `tools` to get all of them.
const tools = new ChronaryToolkit({
  apiKey: chronaryApiKey,
  tools: ['list_agents', 'list_calendars', 'get_availability', 'create_event', 'list_events'],
}).getTools();

const today = new Date().toISOString().slice(0, 10);

const agent = new Agent({
  id: 'scheduler',
  name: 'Scheduler',
  instructions: `You are a calendar scheduling assistant. Today is ${today} (UTC). Use the Chronary tools to read and write calendar data. Use the first agent and its first calendar unless the user names one. Confirm what you did in plain English at the end.`,
  // Mastra's model router reads OPENAI_API_KEY. Any Mastra-supported model works.
  model: 'openai/gpt-4o',
  tools,
});

const userPrompt =
  process.argv.slice(2).join(' ').trim() ||
  'Check when I am free tomorrow between 13:00 and 17:00 UTC, book a 30-minute "Project sync" in the first free slot, then list everything on my calendar for tomorrow.';

console.log(`> ${userPrompt}\n`);

const result = await agent.generate(userPrompt, { maxSteps: 10 });

for (const step of result.steps) {
  for (const call of step.toolCalls) {
    console.log(`  → ${call.payload.toolName}(${JSON.stringify(call.payload.args)})`);
  }
}

console.log(`\n${result.text}`);
