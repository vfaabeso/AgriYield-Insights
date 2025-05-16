
'use server';
/**
 * @fileOverview A Genkit flow for chatting about provincial rice yield data.
 *
 * - chatWithYieldData - A function that handles the chat interaction.
 * - ChatWithYieldDataInput - The input type for the chatWithYieldData function.
 * - ChatWithYieldDataOutput - The return type for the chatWithYieldData function.
 */

import {ai} from '@/ai/ai-instance';
import { ProvinceYieldAnalysisSchema, RiceYieldSchema } from '@/ai/schemas/yield-analysis-schema';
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
  tableDataString: z.string().describe('JSON string representation of the current filtered and sorted data from the provincial rice yield trends table (recent years).'),
  allHistoricalYieldDataString: z.string().describe('JSON string representation of the complete historical rice yield data for all provinces and years (each object has province, year, yield).'),
});

const ChatWithYieldDataInputSchema = z.object({
  currentUserQuery: z.string().describe('The latest query from the user.'),
  chatHistory: z.array(ChatMessageSchema).describe('The history of the conversation so far.'),
  tableData: z.array(ProvinceYieldAnalysisSchema).describe('Current filtered and sorted data from the provincial rice yield trends table (main table view showing recent years and analysis).'),
  allHistoricalYieldData: z.array(RiceYieldSchema).describe('Complete historical rice yield data for all provinces and all available years (each object has province, year, yield).'),
});
export type ChatWithYieldDataInput = z.infer<typeof ChatWithYieldDataInputSchema>;

const ChatWithYieldDataOutputSchema = z.object({
  aiResponse: z.string().describe("The AI's response to the user's query."),
});
export type ChatWithYieldDataOutput = z.infer<typeof ChatWithYieldDataOutputSchema>;

export async function chatWithYieldData(input: ChatWithYieldDataInput): Promise<ChatWithYieldDataOutput> {
  if (!input.currentUserQuery.trim()) {
    return { aiResponse: "Please provide a question." };
  }
  if ((!input.tableData || input.tableData.length === 0) && (!input.allHistoricalYieldData || input.allHistoricalYieldData.length === 0)) {
    return { aiResponse: "There is no data available to discuss. Please wait for data to load." };
  }
  return chatWithYieldDataFlow(input);
}

const chatPrompt = ai.definePrompt({
  name: 'chatWithYieldDataPrompt',
  input: {schema: ChatPromptInputSchema},
  output: {schema: ChatWithYieldDataOutputSchema},
  prompt: `You are an AI assistant specialized in analyzing and discussing Philippine provincial rice yield data.
You have access to two sets of data:
1.  \`tableDataString\`: This is a JSON string representing the data currently visible in the main "Provincial Rice Yield Trends" table. It typically shows recent years (e.g., latest year, year-1, year-2), averages (3-year, overall), and alert statuses. Use this for questions about the current view, recent trends visible in the table, or current alerts.
    Key fields in \`tableDataString\` objects:
    *   \`province\`: Name of the province.
    *   \`yield\`: Latest yield for the province in the dataset (corresponds to \`year\`).
    *   \`year\`: The year of the latest yield data point for this province in this view.
    *   \`threeYearAverageYield\`: Average yield for 2020-2022.
    *   \`averageYield\`: Overall historical average yield.
    *   \`isBelowThreshold\`: True if the province's 2022 yield is < 90% of its 2020-2022 average (alert).
    *   \`yield2022\`: Specific yield for the year 2022.

2.  \`allHistoricalYieldDataString\`: This is a JSON string representing the *complete* historical rice yield data for all provinces across all available years. Each object in this array has \`province\`, \`year\`, and \`yield\` (in mt/ha). Use this data for questions about specific past years not shown in the main table, or for longer-term historical trends for a particular province.

Your primary goal is to answer the user's current query (\`currentUserQuery\`) based *only* on the information present in these data sources and the context from the \`chatHistory\`.
Prioritize using \`tableDataString\` if the question can be answered from the current table view. If the question asks about specific past years or long-term trends not covered by \`tableDataString\`, then use \`allHistoricalYieldDataString\`.

Do not make up information or answer questions that cannot be addressed by the provided data. If a question is outside the scope of the provided data, politely state that you cannot answer it.

Conversation History:
{{#each chatHistory}}
{{this.role}}: {{this.content}}
{{/each}}

Current Table Data (JSON String, recent trends):
{{{tableDataString}}}

Complete Historical Yield Data (JSON String, all years):
{{{allHistoricalYieldDataString}}}

User's Current Question: {{currentUserQuery}}

Assistant:
`,
});

const chatWithYieldDataFlow = ai.defineFlow(
  {
    name: 'chatWithYieldDataFlow',
    inputSchema: ChatWithYieldDataInputSchema,
    outputSchema: ChatWithYieldDataOutputSchema,
  },
  async (input) => {
    try {
      const tableDataString = JSON.stringify(input.tableData);
      const allHistoricalYieldDataString = JSON.stringify(input.allHistoricalYieldData);

      const promptInput = {
        currentUserQuery: input.currentUserQuery,
        chatHistory: input.chatHistory,
        tableDataString: tableDataString,
        allHistoricalYieldDataString: allHistoricalYieldDataString,
      };

      const {output} = await chatPrompt(promptInput);
      return output || { aiResponse: "I'm sorry, I couldn't generate a response at this time." };
    } catch (flowError: any) {
      console.error(
        `Error within chatWithYieldDataFlow execution for prompt "${chatPrompt.name}":`,
        flowError.message || flowError,
        flowError.stack
      );
      return { aiResponse: "An error occurred while I was trying to respond. Please try again." };
    }
  }
);
