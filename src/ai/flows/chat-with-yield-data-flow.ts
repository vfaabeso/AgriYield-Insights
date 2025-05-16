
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
  input: {schema: ChatWithYieldDataInputSchema},
  output: {schema: ChatWithYieldDataOutputSchema},
  prompt: `You are an AI assistant specialized in analyzing and discussing Philippine provincial rice yield data.
The user will provide you with a table of data (\`tableData\`) and a history of your conversation (\`chatHistory\`).
Your primary goal is to answer the user's current query (\`currentUserQuery\`) based *only* on the information present in the \`tableData\` and the context from the \`chatHistory\`.

Do not make up information or answer questions that cannot be addressed by the provided \`tableData\`. If a question is outside the scope of the \`tableData\`, politely state that you cannot answer it.

Key fields in \`tableData\` objects:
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
{{#if (eq this.role "user")}}User: {{this.content}}{{/if}}
{{#if (eq this.role "assistant")}}Assistant: {{this.content}}{{/if}}
{{/each}}

Current Table Data:
{{{jsonEncode tableData}}}

User's Current Question: {{currentUserQuery}}

Assistant:
`,
});

// Helper to stringify JSON for the prompt, as direct object injection might not be well-handled by all models in complex prompts.
// Handlebars itself doesn't have a built-in JSON stringify, so we pass it pre-stringified or use a custom helper if available.
// For this setup, we'll assume a 'jsonEncode' helper is available or the model handles structured data well.
// If not, pre-stringify 'tableData' before passing to the prompt.
// Genkit's default Handlebars setup might not have 'jsonEncode', so we'll use a simple string representation for now.
// A better approach would be to register a custom Handlebars helper if complex JSON is needed directly in the prompt.
// For simplicity in this example, the prompt will receive it as `{{{jsonEncode tableData}}}` assuming such helper could exist or model handles it.
// A more robust way if no helper: pre-stringify in the flow or use a simpler representation.

const chatWithYieldDataFlow = ai.defineFlow(
  {
    name: 'chatWithYieldDataFlow',
    inputSchema: ChatWithYieldDataInputSchema,
    outputSchema: ChatWithYieldDataOutputSchema,
  },
  async (input) => {
    try {
      // For the prompt, it's often better to pass large data like tableData as a string
      // if the model/templating doesn't handle complex objects perfectly.
      // However, Genkit's `definePrompt` with Zod schemas aims to handle this.
      // We will use a custom Handlebars helper for JSON encoding.
      const handlebarsOptions = {
        helpers: {
          jsonEncode: function(context: any) {
            return JSON.stringify(context);
          },
          eq: function(a: any, b: any) {
            return a === b;
          }
        }
      };

      const {output} = await chatPrompt(input, { handlebarsOptions });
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

