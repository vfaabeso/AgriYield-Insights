
'use server';
/**
 * @fileOverview A Genkit flow to summarize provincial rice yield data.
 *
 * - summarizeYieldTable - A function that takes processed yield data and returns an AI-generated summary.
 * - SummarizeYieldTableInput - The input type for the summarizeYieldTable function.
 * - SummarizeYieldTableOutput - The return type for the summarizeYieldTable function.
 */

import {ai} from '@/ai/ai-instance';
import { ProvinceYieldAnalysisSchema } from '@/ai/schemas/yield-analysis-schema';
import {z} from 'genkit';

// External input schema for the exported function
const SummarizeYieldTableInputSchema = z.object({
  tableData: z.array(ProvinceYieldAnalysisSchema).describe("Current filtered and sorted data from the provincial rice yield trends table. This may be a subset of all available data if filters are applied by the user.")
});
export type SummarizeYieldTableInput = z.infer<typeof SummarizeYieldTableInputSchema>;

// Internal schema for the prompt, expects a stringified version of tableData
const SummarizeYieldTablePromptInputSchema = z.object({
    tableDataString: z.string().describe("JSON string representation of the current filtered and sorted data from the provincial rice yield trends table.")
});

const SummarizeYieldTableOutputSchema = z.object({
  summary: z.string().describe("An AI-generated summary of the provided rice yield table data.")
});
export type SummarizeYieldTableOutput = z.infer<typeof SummarizeYieldTableOutputSchema>;

export async function summarizeYieldTable(input: SummarizeYieldTableInput): Promise<SummarizeYieldTableOutput> {
  if (!input.tableData || input.tableData.length === 0) {
    return { summary: "No data currently displayed in the table to summarize. Adjust filters or wait for data to load." };
  }
  return summarizeYieldTableFlow(input);
}

const yieldSummaryPrompt = ai.definePrompt({
  name: 'summarizeYieldTablePrompt',
  input: {schema: SummarizeYieldTablePromptInputSchema}, // Use the internal schema for the prompt
  output: {schema: SummarizeYieldTableOutputSchema},
  prompt: `You are an expert agricultural data analyst. Your task is to provide a concise summary of the provided Philippine provincial rice yield data. The data represents the current view of a table, potentially filtered by the user.

Focus on the following based on the provided 'tableDataString':
1.  **Overall Performance:**
    *   Identify any provinces with notably high or low latest yields ('yield' field) or 3-year average yields ('threeYearAverageYield'). Mention specific province names and their values.
    *   Briefly comment on the range of yields seen in the current dataset.
2.  **Yield Alerts ('isBelowThreshold: true'):**
    *   List provinces currently flagged with a yield alert. For each, briefly state the 2022 yield ('yield2022') and its 3-year average ('threeYearAverageYield') to explain the alert.
    *   If no provinces have alerts, state that.
3.  **Potential Trends (General Observations):**
    *   Based on the 'latest yield' vs 'threeYearAverageYield' or 'overallAverageYield', are there any general positive or negative trends visible in the provided subset of data? (e.g., "Several provinces show latest yields significantly above their historical averages.")
    *   Avoid making definitive statements about overall national trends if the data is heavily filtered; refer to it as "trends within the currently displayed data."

Important Data Fields to Consider from the JSON string:
*   \`province\`: Name of the province.
*   \`yield\`: Latest yield for the province in the dataset (corresponds to \`year\`).
*   \`year\`: The year of the latest yield data point.
*   \`threeYearAverageYield\`: Average yield for 2020-2022.
*   \`averageYield\`: Overall historical average yield.
*   \`isBelowThreshold\`: True if 2022 yield is < 90% of 2020-2022 average.
*   \`yield2022\`: Specific yield for the year 2022.

Keep the summary:
*   **Concise:** Aim for 3-5 key bullet points or a short paragraph.
*   **Insightful:** Go beyond just listing numbers; interpret what they might imply.
*   **Data-Driven:** Base all observations strictly on the provided \`tableDataString\`.
*   **Readable:** Use clear language.

Example of a good summary point:
"- Isabela shows a high latest yield of 4.5 mt/ha, significantly above its 3-year average of 3.8 mt/ha.
- Alert: Bataan's 2022 yield (2.5 mt/ha) is critically below its '20-'22 average (3.5 mt/ha)."

Do not make up data or speculate beyond what's provided. If the tableDataString represents an empty or very small dataset, state that insights are limited.

Provided table data (JSON String):
{{{tableDataString}}}
`,
});

const summarizeYieldTableFlow = ai.defineFlow(
  {
    name: 'summarizeYieldTableFlow',
    inputSchema: SummarizeYieldTableInputSchema, // Flow input is still the array of objects
    outputSchema: SummarizeYieldTableOutputSchema,
  },
  async (input) => {
    try {
      // Stringify the tableData before passing it to the prompt
      const tableDataString = JSON.stringify(input.tableData);
      const promptInput = { tableDataString: tableDataString };

      const {output} = await yieldSummaryPrompt(promptInput);
      return output || { summary: "Could not generate a summary at this time." };
    } catch (flowError: any) {
      console.error(
        `Error within summarizeYieldTableFlow execution for prompt "${yieldSummaryPrompt.name}":`,
        flowError.message || flowError,
        flowError.stack 
      );
      return { summary: "An error occurred while generating the summary." };
    }
  }
);

