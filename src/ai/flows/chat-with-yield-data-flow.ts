
'use server';
/**
 * @fileOverview A Genkit flow for chatting about provincial rice yield data.
 *
 * - chatWithYieldData - A function that handles the chat interaction.
 * - ChatWithYieldDataInput - The input type for the chatWithYieldData function.
 * - ChatWithYieldDataOutput - The return type for the chatWithYieldData function.
 */

import {ai} from '@/ai/ai-instance';
import { ProvinceYieldAnalysisSchema } from '@/ai/schemas/yield-analysis-schema';
import {z} from 'genkit';

const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// Intermediate schema for the prompt, including the stringified table data
const ChatPromptInputSchema = z.object({
  currentUserQuery: z.string(),
  chatHistory: z.array(ChatMessageSchema),
  tableDataString: z.string().describe('JSON string representation of the current filtered and sorted data from the provincial rice yield trends table.'),
});

const ChatWithYieldDataInputSchema = z.object({
  currentUserQuery: z.string().describe('The latest query from the user.'),
  chatHistory: z.array(ChatMessageSchema).describe('The history of the conversation so far.'),
  tableData: z.array(ProvinceYieldAnalysisSchema).describe('Current filtered and sorted data from the provincial rice yield trends table.'),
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
  if (!input.tableData || input.tableData.length === 0) {
    return { aiResponse: "There is no data in the table to discuss. Please adjust filters or wait for data to load." };
  }
  return chatWithYieldDataFlow(input);
}

const chatPrompt = ai.definePrompt({
  name: 'chatWithYieldDataPrompt',
  input: {schema: ChatPromptInputSchema}, // Use the intermediate schema
  output: {schema: ChatWithYieldDataOutputSchema},
  prompt: `You are an AI assistant specialized in analyzing and discussing Philippine provincial rice yield data.
The user will provide you with a table of data (as a JSON string in \`tableDataString\`) and a history of your conversation (\`chatHistory\`).
Your primary goal is to answer the user's current query (\`currentUserQuery\`) based *only* on the information present in the \`tableDataString\` and the context from the \`chatHistory\`.

Do not make up information or answer questions that cannot be addressed by the provided \`tableDataString\`. If a question is outside the scope of the \`tableDataString\`, politely state that you cannot answer it.

Key fields in \`tableData\` objects (within the JSON string):
*   \`province\`: Name of the province.
*   \`yield\`: Latest yield for the province in the dataset (corresponds to \`year\`).
*   \`year\`: The year of the latest yield data point for this province.
*   \`threeYearAverageYield\`: Average yield for 2020-2022.
*   \`averageYield\`: Overall historical average yield.
*   \`isBelowThreshold\`: True if the province's 2022 yield is < 90% of its 2020-2022 average (alert).
*   \`yield2022\`: Specific yield for the year 2022.

Focus on:
*   Identifying trends (e.g., provinces with increasing/decreasing yields).
*   Highlighting alerts (\`isBelowThreshold: true\`).
*   Comparing specific provinces.
*   Answering questions about specific yield values or averages from the table.

Conversation History:
{{#each chatHistory}}
{{this.role}}: {{this.content}}
{{/each}}

Current Table Data (JSON String):
{{{tableDataString}}}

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
      const promptInput = {
        currentUserQuery: input.currentUserQuery,
        chatHistory: input.chatHistory,
        tableDataString: tableDataString,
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
