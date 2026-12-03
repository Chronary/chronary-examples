/**
 * LangGraph + Chronary toolkit — a two-node tool-calling agent.
 *
 * The toolkit's `/langchain` adapter returns Chronary's calendar tools as
 * LangChain `StructuredTool`s. LangGraph takes them as they are: bind them to
 * the model, hand them to a `ToolNode`, and loop agent → tools → agent until
 * the model answers in text.
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage, isAIMessage } from '@langchain/core/messages';
import { END, MessagesAnnotation, START, StateGraph } from '@langchain/langgraph';
import { ToolNode, toolsCondition } from '@langchain/langgraph/prebuilt';
import { ChronaryToolkit } from '@chronary/toolkit/langchain';

const chronaryApiKey = process.env.CHRONARY_API_KEY;
if (!chronaryApiKey) throw new Error('CHRONARY_API_KEY is not set');
if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set');

// The same five tools every framework example uses. Drop `tools` to get all of them.
const tools = new ChronaryToolkit({
  apiKey: chronaryApiKey,
  tools: ['list_agents', 'list_calendars', 'get_availability', 'create_event', 'list_events'],
}).getTools();

const model = new ChatOpenAI({ model: 'gpt-4o' }).bindTools(tools);

const graph = new StateGraph(MessagesAnnotation)
  .addNode('agent', async (state) => ({ messages: [await model.invoke(state.messages)] }))
  .addNode('tools', new ToolNode(tools))
  .addEdge(START, 'agent')
  .addConditionalEdges('agent', toolsCondition, ['tools', END])
  .addEdge('tools', 'agent')
  .compile();

const today = new Date().toISOString().slice(0, 10);
const userPrompt =
  process.argv.slice(2).join(' ').trim() ||
  'Check when I am free tomorrow between 13:00 and 17:00 UTC, book a 30-minute "Project sync" in the first free slot, then list everything on my calendar for tomorrow.';

console.log(`> ${userPrompt}\n`);

const result = await graph.invoke(
  {
    messages: [
      new SystemMessage(
        `You are a calendar scheduling assistant. Today is ${today} (UTC). Use the Chronary tools to read and write calendar data. Use the first agent and its first calendar unless the user names one. Confirm what you did in plain English at the end.`,
      ),
      new HumanMessage(userPrompt),
    ],
  },
  { recursionLimit: 20 },
);

for (const message of result.messages) {
  if (isAIMessage(message)) {
    for (const call of message.tool_calls ?? []) {
      console.log(`  → ${call.name}(${JSON.stringify(call.args)})`);
    }
  }
}

console.log(`\n${result.messages.at(-1)?.text ?? ''}`);
