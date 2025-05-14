
'use server';
/**
 * @fileOverview A Genkit flow to interpret rice yield data from CSV (JSON format).
 *
 * - interpretYieldData - A function that takes raw JSON data (from CSV) and transforms it into structured RiceYield.
 * - InterpretYieldDataInput - The input type for the interpretYieldData function.
 * - InterpretYieldDataOutput - The return type for the interpretYieldData function (RiceYield[]).
 */

import {ai} from '@/ai/ai-instance';
import type { RiceYield } from '@/services/philippines-statistics-authority';
import {z} from 'genkit';

const InterpretYieldDataInputSchema = z.object({
  jsonData: z
    .array(z.record(z.string().or(z.number()).or(z.boolean()).or(z.null())))
    .describe(
      'An array of objects, where each object represents a row from the CSV file. Keys are column headers.'
    ),
});
export type InterpretYieldDataInput = z.infer<typeof InterpretYieldDataInputSchema>;

// Define the Zod schema for a single RiceYield object
const RiceYieldSchema = z.object({
  province: z.string().describe('The name of the Philippine province.'),
  year: z.number().describe('The year of the data entry.'),
  yield: z.number().describe('The rice yield in metric tons per hectare (mt/ha).'),
});

// Define the Zod schema for an array of RiceYield objects
const InterpretYieldDataOutputSchema = z.array(RiceYieldSchema);
export type InterpretYieldDataOutput = z.infer<typeof InterpretYieldDataOutputSchema>;


export async function interpretYieldData(input: InterpretYieldDataInput): Promise<InterpretYieldDataOutput> {
  if (!input.jsonData || input.jsonData.length === 0) {
    return [];
  }
  return interpretYieldDataFlow(input);
}

const yieldPrompt = ai.definePrompt({
  name: 'interpretYieldDataPrompt',
  input: {schema: InterpretYieldDataInputSchema},
  output: {schema: InterpretYieldDataOutputSchema},
  prompt: `You are a data processing expert. Your task is to interpret JSON data, originally from a CSV file, and transform it into a structured format for agricultural analysis.
The input is an array of objects, where each object represents a row from the CSV, and the keys are column headers from the CSV.

The CSV columns include:
- "Ecosystem/Croptype": Describes the type of rice (e.g., "Irrigated Palay", "Rainfed Palay", "Palay").
- "Geolocation": Specifies the location, which can be the entire country ("PHILIPPINES"), a region (e.g., "REGION I"), or a specific province (e.g., "Abra", "Agusan del Norte").
- Multiple columns representing yearly data, formatted as "[Year] Annual" (e.g., "1987 Annual", "2023 Annual"). These columns contain the yield values. Values can be numbers or "N/A".

Your goal is to extract rice yield data for **specific provinces** for each **year** where an **annual yield** is available.

Transform the input array into an array of objects, where each object has the following structure:
{
  "province": "string (the identified province name)",
  "year": "number (the identified year)",
  "yield": "number (the identified annual yield value in metric tons per hectare)"
}

Follow these rules for transformation:

1.  **Filter by Geolocation**:
    *   Only process rows where "Geolocation" refers to a specific province.
    *   You MUST IGNORE rows where "Geolocation" is "PHILIPPINES" or starts with "REGION " (e.g., "REGION I", "REGION II", etc.). Note the space after REGION.
    *   The value from the "Geolocation" column for valid rows will be the "province" in your output. Remove any leading/trailing whitespace from the province name.

2.  **Process Rows and Prioritize by Ecosystem/Croptype**:
    *   The input \`jsonData\` contains multiple rows. Each row has a "Geolocation" and an "Ecosystem/Croptype".
    *   You need to produce a unique set of output records where each \`(province, year)\` pair is unique.
    *   If there are multiple input rows for the same "Geolocation" (province) that could provide data for the same year (through their respective "[Year] Annual" columns), you must select the data from only ONE of these input rows based on the "Ecosystem/Croptype" priority:
        1.  "Palay"
        2.  "Irrigated Palay"
        3.  "Rainfed Palay"
    *   For example, if for "Abra" and year 2020, there's an input row with "Ecosystem/Croptype": "Palay" and yield 3.0 from its "2020 Annual" column, AND another input row with "Ecosystem/Croptype": "Irrigated Palay" and yield 3.2 from its "2020 Annual" column, you MUST choose the data from the "Palay" row for Abra, 2020. The output for Abra, 2020 would be based on the "Palay" yield (3.0 in this example).
    *   If "Palay" is not found for a province-year combination from any input row, then look for "Irrigated Palay". If that's also not found, look for "Rainfed Palay".
    *   If none of these three specific croptypes ("Palay", "Irrigated Palay", "Rainfed Palay") are found for a specific province-year combination across all relevant input rows, then no output record should be generated for that province-year.

3.  **Extract Year and Yield**:
    *   For each input row that meets the Geolocation criteria:
        *   Scan all column headers in that row.
        *   Identify columns that match the pattern "[Year] Annual" (e.g., "1990 Annual", "2021 Annual"). The [Year] part will be a four-digit number.
        *   For each such column found:
            *   The "year" is the numeric part extracted from the column header (e.g., 1990 from "1990 Annual").
            *   The "yield" is the value in that cell for the current row.
            *   If the yield value is the string "N/A", or if it's missing, or if it cannot be parsed into a valid number, you should consider this specific year's data for this row as invalid. It should not contribute to an output record. Only proceed if the yield is a valid number.

4.  **Construct Output Objects**:
    *   After considering all input rows and applying the Geolocation filter, Ecosystem/Croptype prioritization, and Year/Yield extraction:
    *   For every valid combination of province, year, and numeric yield value identified according to all rules above, create an output object: \`{"province": "ProvinceName", "year": YYYY, "yield": YieldValue}\`.
    *   Ensure that the final list of output objects contains at most one entry for each (province, year) pair, based on the prioritization in step 2.

Example of processing logic:
Consider input rows:
Row A: { "Ecosystem/Croptype": "Irrigated Palay", "Geolocation": "Abra", ..., "2020 Annual": 3.2, ... }
Row B: { "Ecosystem/Croptype": "Palay", "Geolocation": "Abra", ..., "2020 Annual": 3.0, ... }
Row C: { "Ecosystem/Croptype": "Rainfed Palay", "Geolocation": "Bataan", ..., "2020 Annual": 2.5, ... }

Output for year 2020:
- For "Abra", 2020: use yield 3.0 (from Row B, because "Palay" has higher priority than "Irrigated Palay").
- For "Bataan", 2020: use yield 2.5 (from Row C, assuming no "Palay" or "Irrigated Palay" rows exist for Bataan 2020).

Input data:
{{{jsonData jsonData}}}

Generate a JSON array of the structured rice yield data. Make sure the output is just the array, without any surrounding text or explanations.
`,
});

const interpretYieldDataFlow = ai.defineFlow(
  {
    name: 'interpretYieldDataFlow',
    inputSchema: InterpretYieldDataInputSchema,
    outputSchema: InterpretYieldDataOutputSchema,
  },
  async (input) => {
    const {output} = await yieldPrompt(input);
    return output || []; // Return an empty array if output is null/undefined
  }
);
