
'use server';
/**
 * @fileOverview A Genkit flow to summarize agricultural data, including provincial rice yield and regional consumption.
 *
 * - summarizeAgriData - A function that takes processed yield and consumption data and returns an AI-generated summary.
 * - SummarizeAgriDataInput - The input type for the function.
 * - SummarizeAgriDataOutput - The return type for the function.
 */

import {ai} from '@/ai/ai-instance';
import { ProvinceYieldAnalysisSchema } from '@/ai/schemas/yield-analysis-schema';
import { RegionConsumptionAnalysisSchema } from '@/ai/schemas/consumption-analysis-schema';
import {z} from 'genkit';

// External input schema for the exported function
const SummarizeAgriDataInputSchema = z.object({
  tableData: z.array(ProvinceYieldAnalysisSchema).optional().describe("Current filtered and sorted data from the provincial rice yield trends table. This may be a subset of all available data if filters are applied by the user."),
  consumptionData: z.array(RegionConsumptionAnalysisSchema).optional().describe("Data on regional rice production versus consumption.")
});
export type SummarizeAgriDataInput = z.infer<typeof SummarizeAgriDataInputSchema>;

// Internal schema for the prompt, expects stringified versions
const SummarizeAgriDataPromptInputSchema = z.object({
    tableDataString: z.string().optional().describe("JSON string representation of the current filtered and sorted data from the provincial rice yield trends table."),
    consumptionDataString: z.string().optional().describe("JSON string representation of regional rice production vs. consumption data.")
});

const SummarizeAgriDataOutputSchema = z.object({
  summary: z.string().describe("An AI-generated summary of the provided agricultural data.")
});
export type SummarizeAgriDataOutput = z.infer<typeof SummarizeAgriDataOutputSchema>;

export async function summarizeAgriData(input: SummarizeAgriDataInput): Promise<SummarizeAgriDataOutput> {
  const hasYieldData = input.tableData && input.tableData.length > 0;
  const hasConsumptionData = input.consumptionData && input.consumptionData.length > 0;

  if (!hasYieldData && !hasConsumptionData) {
    return { summary: "No agricultural data currently available to summarize. Please wait for data to load or adjust filters." };
  }
  return summarizeAgriDataFlow(input);
}

const agriSummaryPrompt = ai.definePrompt({
  name: 'summarizeAgriDataPrompt',
  input: {schema: SummarizeAgriDataPromptInputSchema},
  output: {schema: SummarizeAgriDataOutputSchema},
  prompt: `You are an expert agricultural data analyst. Your task is to provide a concise summary of the provided Philippine agricultural data.
You may receive two datasets: provincial rice yield trends and regional rice production vs. consumption data.

If yield data (\`tableDataString\`) is provided:
*   **Overall Yield Performance:** Identify provinces with notably high/low latest yields ('yield' field) or 3-year averages ('threeYearAverageYield'). Mention specific names and values.
*   **Yield Alerts ('isBelowThreshold: true'):** List provinces with yield alerts. For each, state the 2022 yield ('yield2022') and its 3-year average ('threeYearAverageYield').
*   **Yield Trends:** General positive/negative trends visible in the provided yield data.

If regional consumption data (\`consumptionDataString\`) is provided:
*   **Regional Sufficiency:** Identify regions with significant rice production shortfalls (consumption > production) or surpluses in their latest year data. Mention region names and surplus/deficit amounts.
*   **Consumption Trends:** Note any significant historical trends in surplus/deficit for key regions if apparent.

If both datasets are provided, integrate insights from both into a cohesive summary. If only one is provided, focus your summary on that dataset.

Important Yield Data Fields: \`province\`, \`yield\` (latest), \`year\`, \`threeYearAverageYield\`, \`averageYield\`, \`isBelowThreshold\`, \`yield2022\`.
Important Consumption Data Fields (per region in \`consumptionDataString\`): \`region\`, \`latestYearData\` (with \`production\`, \`consumption\`, \`isShortfall\`, \`shortfallAmount\`), \`historicalRecords\` (with \`surplusDeficit\`).

Keep the summary:
*   **Concise:** 3-5 key bullet points or a short paragraph.
*   **Insightful:** Interpret what the numbers imply.
*   **Data-Driven:** Base observations strictly on the provided JSON strings.
*   **Readable:** Use clear language.

If a dataset is empty or not provided, clearly state that insights for that aspect are limited or unavailable.

Provided Provincial Rice Yield Table Data (JSON String, optional):
{{{tableDataString}}}

Provided Regional Rice Production vs. Consumption Data (JSON String, optional):
{{{consumptionDataString}}}
`,
});

const summarizeAgriDataFlow = ai.defineFlow(
  {
    name: 'summarizeAgriDataFlow',
    inputSchema: SummarizeAgriDataInputSchema,
    outputSchema: SummarizeAgriDataOutputSchema,
  },
  async (input) => {
    try {
      const tableDataString = input.tableData && input.tableData.length > 0 ? JSON.stringify(input.tableData) : undefined;
      const consumptionDataString = input.consumptionData && input.consumptionData.length > 0 ? JSON.stringify(input.consumptionData) : undefined;
      
      const promptInput: z.infer<typeof SummarizeAgriDataPromptInputSchema> = {};
      if (tableDataString) promptInput.tableDataString = tableDataString;
      if (consumptionDataString) promptInput.consumptionDataString = consumptionDataString;

      if (!tableDataString && !consumptionDataString) {
        // This case should ideally be caught by the exported wrapper function,
        // but as a safeguard:
        return { summary: "No data provided to the core flow for summarization." };
      }

      const {output} = await agriSummaryPrompt(promptInput);
      return output || { summary: "Could not generate a summary at this time." };
    } catch (flowError: any) {
      console.error(
        `Error within summarizeAgriDataFlow execution for prompt "${agriSummaryPrompt.name}":`,
        flowError.message || flowError,
        flowError.stack 
      );
      return { summary: "An error occurred while generating the summary." };
    }
  }
);
