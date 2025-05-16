
'use server';
/**
 * @fileOverview A Genkit flow for chatting about agricultural data, including
 * provincial rice yield and regional rice consumption.
 *
 * - chatWithAgriData - A function that handles the chat interaction.
 * - ChatWithAgriDataInput - The input type for the function.
 * - ChatWithAgriDataOutput - The return type for the function.
 */

import {ai} from '@/ai/ai-instance';
import { ProvinceYieldAnalysisSchema, RiceYieldSchema } from '@/ai/schemas/yield-analysis-schema';
import { RegionConsumptionAnalysisSchema } from '@/ai/schemas/consumption-analysis-schema';
import {z} from 'genkit';

const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// Intermediate schema for the prompt, including stringified data
const ChatPromptInputSchema = z.object({
  currentUserQuery: z.string(),
  chatHistory: z.array(ChatMessageSchema),
  latestYieldAnalysisString: z.string().describe('JSON string representation of the current filtered and sorted data from the provincial rice yield trends table (recent years).'),
  allHistoricalYieldDataString: z.string().describe('JSON string representation of the complete historical rice yield data for all provinces and years (each object has province, year, yield).'),
  regionConsumptionDataString: z.string().describe('JSON string representation of regional rice production vs. consumption data.'),
});

// Made local to the file, not exported
const ChatWithAgriDataInputSchema = z.object({
  currentUserQuery: z.string().describe('The latest query from the user.'),
  chatHistory: z.array(ChatMessageSchema).describe('The history of the conversation so far.'),
  latestYieldAnalysis: z.array(ProvinceYieldAnalysisSchema).describe('Current filtered and sorted data from the provincial rice yield trends table (main table view showing recent years and analysis for yield).'),
  allHistoricalYieldData: z.array(RiceYieldSchema).describe('Complete historical rice yield data for all provinces and all available years (each object has province, year, yield).'),
  regionConsumptionData: z.array(RegionConsumptionAnalysisSchema).describe('Data on regional rice production versus consumption, including historical trends and recent year summaries.'),
});
export type ChatWithAgriDataInput = z.infer<typeof ChatWithAgriDataInputSchema>;

// Made local to the file, not exported
const ChatWithAgriDataOutputSchema = z.object({
  aiResponse: z.string().describe("The AI's response to the user's query."),
});
export type ChatWithAgriDataOutput = z.infer<typeof ChatWithAgriDataOutputSchema>;

export async function chatWithAgriData(input: ChatWithAgriDataInput): Promise<ChatWithAgriDataOutput> {
  if (!input.currentUserQuery.trim()) {
    return { aiResponse: "Please provide a question." };
  }
  if (
    (!input.latestYieldAnalysis || input.latestYieldAnalysis.length === 0) &&
    (!input.allHistoricalYieldData || input.allHistoricalYieldData.length === 0) &&
    (!input.regionConsumptionData || input.regionConsumptionData.length === 0)
  ) {
    return { aiResponse: "There is no data available to discuss. Please wait for data to load." };
  }
  return chatWithAgriDataFlow(input);
}

const chatPrompt = ai.definePrompt({
  name: 'chatWithAgriDataPrompt',
  input: {schema: ChatPromptInputSchema},
  output: {schema: ChatWithAgriDataOutputSchema},
  prompt: `You are an AI assistant specialized in analyzing and discussing Philippine agricultural data.
You have access to three sets of data:

1.  **Provincial Rice Yield Trends (Recent View - \`latestYieldAnalysisString\`)**:
    *   This is a JSON string representing the data currently visible in the main "Provincial Rice Yield Trends" table. It typically shows recent years (e.g., latest year, year-1, year-2), averages (3-year, overall), and alert statuses for *rice yield per province*.
    *   Use this for questions about the current yield table view, recent yield trends visible in that table, or current yield alerts.
    *   Key fields in objects within \`latestYieldAnalysisString\`: \`province\`, \`yield\` (latest), \`year\` (of latest yield), \`threeYearAverageYield\`, \`averageYield\` (overall historical), \`isBelowThreshold\` (yield alert), \`yield2022\`.

2.  **Complete Historical Provincial Rice Yield Data (\`allHistoricalYieldDataString\`)**:
    *   This is a JSON string representing the *complete* historical rice yield data for all provinces across all available years. Each object has \`province\`, \`year\`, and \`yield\` (in mt/ha).
    *   Use this data for questions about specific past yield years not shown in the main table, or for longer-term historical yield trends for a particular province.

3.  **Regional Rice Production vs. Consumption Data (\`regionConsumptionDataString\`)**:
    *   This is a JSON string representing data on rice production versus consumption at the *regional* level.
    *   Each object in this array represents a region and contains:
        *   \`region\`: Name of the region.
        *   \`latestYearData\`: An object with \`year\`, \`production\`, \`consumption\`, \`isShortfall\` (boolean), and \`shortfallAmount\` for the most recent year for that region.
        *   \`yearMinus1Data\`, \`yearMinus2Data\`: Similar objects for the two preceding years.
        *   \`historicalRecords\`: An array of objects, each with \`year\`, \`production\`, \`consumption\`, and \`surplusDeficit\` for all available historical years for that region.
    *   Use this for questions about regional rice sufficiency, production vs. consumption trends, shortfalls, or surpluses.

Your primary goal is to answer the user's current query (\`currentUserQuery\`) based *only* on the information present in these data sources and the context from the \`chatHistory\`.
Infer which dataset(s) are most relevant to the user's question.

Do not make up information or answer questions that cannot be addressed by the provided data. If a question is outside the scope of the provided data, politely state that you cannot answer it.

Conversation History:
{{#each chatHistory}}
{{this.role}}: {{this.content}}
{{/each}}

Current Provincial Rice Yield Table Data (JSON String, recent trends):
{{{latestYieldAnalysisString}}}

Complete Historical Provincial Rice Yield Data (JSON String, all years):
{{{allHistoricalYieldDataString}}}

Regional Rice Production vs. Consumption Data (JSON String):
{{{regionConsumptionDataString}}}

User's Current Question: {{currentUserQuery}}

Assistant:
`,
});

const chatWithAgriDataFlow = ai.defineFlow(
  {
    name: 'chatWithAgriDataFlow',
    inputSchema: ChatWithAgriDataInputSchema,
    outputSchema: ChatWithAgriDataOutputSchema,
  },
  async (input) => {
    try {
      const latestYieldAnalysisString = JSON.stringify(input.latestYieldAnalysis);
      const allHistoricalYieldDataString = JSON.stringify(input.allHistoricalYieldData);
      const regionConsumptionDataString = JSON.stringify(input.regionConsumptionData);

      const promptInput = {
        currentUserQuery: input.currentUserQuery,
        chatHistory: input.chatHistory,
        latestYieldAnalysisString: latestYieldAnalysisString,
        allHistoricalYieldDataString: allHistoricalYieldDataString,
        regionConsumptionDataString: regionConsumptionDataString,
      };

      const {output} = await chatPrompt(promptInput);
      return output || { aiResponse: "I'm sorry, I couldn't generate a response at this time." };
    } catch (flowError: any) {
      console.error(
        `Error within chatWithAgriDataFlow execution for prompt "${chatPrompt.name}":`,
        flowError.message || flowError,
        flowError.stack
      );
      return { aiResponse: "An error occurred while I was trying to respond. Please try again." };
    }
  }
);
