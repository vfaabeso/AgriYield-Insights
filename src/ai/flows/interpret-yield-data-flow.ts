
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
  prompt: `You are a data processing expert. Your task is to interpret JSON data, originally from a pre-cleaned CSV file, and transform it into a structured format for agricultural analysis.
The input is an array of objects, where each object represents a row from the CSV, and the keys are column headers from the CSV.

The relevant CSV columns are:
- "Ecosystem/Croptype": Describes the type of rice. This will ONLY be "Irrigated Palay" or "Rainfed Palay".
- "Geolocation": Specifies the location. ALL entries in this column are now considered actual province names due to pre-cleaning.
- Multiple columns representing yearly data, formatted as "[Year] Annual" (e.g., "1987 Annual", "2023 Annual"). These columns contain the yield values. Values can be numbers or "N/A".

Your goal is to extract rice yield data for each province for each year where an annual yield is available.

Transform the input \`jsonData\` array into an array of objects, where each object has the following structure:
{
  "province": "string (the province name from Geolocation)",
  "year": "number (the identified year from the column header)",
  "yield": "number (the identified annual yield value in metric tons per hectare)"
}
Each object in the output array MUST conform to this structure and contain all three fields.

Follow these rules for transformation:

1.  **Identify Province**:
    *   For each input row, the value in the "Geolocation" column is the province name. Trim any leading or trailing whitespace.

2.  **Process Rows and Prioritize by Ecosystem/Croptype**:
    *   You need to produce a unique set of output records where each (\`province\`, \`year\`) pair is unique.
    *   If there are multiple input rows for the same "Geolocation" (province) that could provide data for the same year (through their respective "[Year] Annual" columns), you must select the data from only ONE of these input rows based on the "Ecosystem/Croptype" priority:
        1.  "Irrigated Palay" (Highest priority)
        2.  "Rainfed Palay" (Use only if "Irrigated Palay" is not available for that specific province-year combination)

3.  **Extract Year and Yield**:
    *   For each input row:
        *   Scan all column headers in that row.
        *   Identify columns that match the pattern "[Year] Annual" (e.g., "1990 Annual", "2021 Annual"). The [Year] part will be a four-digit number.
        *   For each such column found:
            *   The "year" is the numeric part extracted from the column header (e.g., 1990 from "1990 Annual"). This MUST be a valid number.
            *   The "yield" is the value in that cell for the current row. This MUST be a valid number.
            *   If the yield value is the string "N/A", or if it's missing, or if it cannot be parsed into a valid number, this specific year's data for this row is considered invalid. **Do not create an output entry from this specific invalid data point.** It should be completely ignored for output generation purposes.
            *   Similarly, if the year cannot be extracted as a valid number from the column header, it should not be used.

4.  **Construct Output Objects (Strict Adherence and Omission of Incomplete Data)**:
    *   For each potential data point derived from the input (after applying Rules 1, 2, and 3), you must decide whether to create an output object.
    *   An output object \`{"province": "ProvinceName", "year": YYYY, "yield": YieldValue}\` is VALID and should be created ONLY IF ALL THREE of the following conditions are true:
        a.  "ProvinceName" is a valid province name (string), identified according to Rule 1.
        b.  YYYY is a valid, parsable number representing the year, extracted according to Rule 3.
        c.  YieldValue is a valid, parsable number representing the yield (it cannot be "N/A", missing, or non-numeric), extracted according to Rule 3 and prioritized by Rule 2.
    *   **Crucially, if ANY of these conditions (a, b, or c) are NOT met for a potential province-year data point, you MUST NOT generate an output object for it.** For example, if processing "Aurora" for year 2005 and the final selected yield value (after croptype prioritization) is "N/A" or missing, then the entire entry for "Aurora, 2005" must be omitted from the output array. Do not create an object like \`{"province": "Aurora", "year": 2005}\` without a valid \`yield\`.
    *   The final list of output objects MUST contain at most one entry for each (\`province\`, \`year\`) pair, based on the prioritization in rule 2.
    *   Every object in the final output array must have all three properties: \`province\`, \`year\`, and \`yield\`. Do not include objects that are missing any of these.

Input data:
{{{jsonData}}}

Generate a JSON array containing ALL structured rice yield data entries that can be validly extracted from the ENTIRE \`jsonData\` input according to ALL the rules specified above.
The output MUST be ONLY this JSON array, without any surrounding text or explanations.
Every object in the output array MUST strictly adhere to the defined schema: it MUST have all three properties (\`province\`, \`year\`, and \`yield\`), and each property must contain a valid, non-null value of the correct type as described.
**Critically, do NOT include empty objects (e.g., \`{}\`) in the output array. If an input row (or combination of rows after croptype prioritization) cannot be processed into a complete and valid output object with all three required fields, it MUST be entirely omitted from the output array.** Ensure you process all rows in the input \`jsonData\` and attempt to generate an output record for every valid province-year combination found. Do not stop processing the \`jsonData\` input prematurely.
`,
});

const interpretYieldDataFlow = ai.defineFlow(
  {
    name: 'interpretYieldDataFlow',
    inputSchema: InterpretYieldDataInputSchema,
    outputSchema: InterpretYieldDataOutputSchema,
  },
  async (input) => {
    try {
      const {output} = await yieldPrompt(input);
      return output || []; // Return an empty array if output is null/undefined
    } catch (flowError: any) {
      console.error(
        `Error within interpretYieldDataFlow execution for prompt "${yieldPrompt.name}":`,
        flowError.message || flowError,
        flowError.stack // Log the full stack trace for more details
      );
      return []; // Return empty array on error
    }
  }
);

