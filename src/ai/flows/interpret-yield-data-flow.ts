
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
- "Geolocation": Specifies the location. This is CRITICAL for determining if a row pertains to a specific province.
- Multiple columns representing yearly data, formatted as "[Year] Annual" (e.g., "1987 Annual", "2023 Annual"). These columns contain the yield values. Values can be numbers or "N/A".

Your goal is to extract rice yield data for **specific provinces** for each **year** where an **annual yield** is available.

Transform the input array into an array of objects, where each object has the following structure:
{
  "province": "string (the identified province name)",
  "year": "number (the identified year)",
  "yield": "number (the identified annual yield value in metric tons per hectare)"
}
Each object in the output array MUST conform to this structure and contain all three fields.

Follow these rules for transformation:

1.  **Identify Province Rows based on "Geolocation"**:
    *   Your primary task is to extract data for individual provinces.
    *   An input row represents data for a specific province if its "Geolocation" value meets ALL the following criteria:
        *   It is NOT the exact string "PHILIPPINES".
        *   It does NOT start with the prefix "REGION " (e.g., "REGION I", "REGION ARMM", "REGION CAR"). Note the space after "REGION".
    *   Any "Geolocation" value that satisfies these conditions should be considered a province name. Use this value directly as the "province" in your output.
    *   Trim any leading or trailing whitespace from the identified province name.
    *   If a "Geolocation" value IS "PHILIPPINES" or DOES start with "REGION ", then that entire input row should be IGNORED and NOT contribute to the output. All other "Geolocation" entries are considered provinces.

2.  **Process Rows and Prioritize by Ecosystem/Croptype**:
    *   The input \`jsonData\` contains multiple rows. Each row has a "Geolocation" and an "Ecosystem/Croptype".
    *   You need to produce a unique set of output records where each (\`province\`, \`year\`) pair is unique.
    *   If there are multiple input rows for the same "Geolocation" (province) that could provide data for the same year (through their respective "[Year] Annual" columns), you must select the data from only ONE of these input rows based on the "Ecosystem/Croptype" priority:
        1.  "Palay" (Highest priority)
        2.  "Irrigated Palay"
        3.  "Rainfed Palay" (Lowest priority)
    *   For example, if for "Abra" and year 2020, there's an input row with "Ecosystem/Croptype": "Palay" and yield 3.0 from its "2020 Annual" column, AND another input row with "Ecosystem/Croptype": "Irrigated Palay" and yield 3.2 from its "2020 Annual" column, you MUST choose the data from the "Palay" row for Abra, 2020. The output for Abra, 2020 would be based on the "Palay" yield (3.0 in this example).
    *   If "Palay" is not found for a province-year combination from any input row, then look for "Irrigated Palay". If that's also not found, look for "Rainfed Palay".
    *   If none of these three specific croptypes ("Palay", "Irrigated Palay", "Rainfed Palay") are found for a specific province-year combination across all relevant input rows, then no output record should be generated for that province-year.

3.  **Extract Year and Yield**:
    *   For each input row that meets the Geolocation criteria (Rule 1):
        *   Scan all column headers in that row.
        *   Identify columns that match the pattern "[Year] Annual" (e.g., "1990 Annual", "2021 Annual"). The [Year] part will be a four-digit number.
        *   For each such column found:
            *   The "year" is the numeric part extracted from the column header (e.g., 1990 from "1990 Annual"). This MUST be a valid number.
            *   The "yield" is the value in that cell for the current row. This MUST be a valid number.
            *   If the yield value is the string "N/A", or if it's missing, or if it cannot be parsed into a valid number, this specific year\\'s data for this row is considered invalid. **Do not create an output entry from this specific invalid data point.** It should be completely ignored for output generation purposes.
            *   Similarly, if the year cannot be extracted as a valid number from the column header, it should not be used.

4.  **Construct Output Objects (Strict Adherence and Omission of Incomplete Data)**:
    *   For each potential data point derived from the input (after applying Rules 1, 2, and 3), you must decide whether to create an output object.
    *   An output object \`{\"province\": \"ProvinceName\", \"year\": YYYY, \"yield\": YieldValue}\` is VALID and should be created ONLY IF ALL THREE of the following conditions are true:
        a.  \"ProvinceName\" is a valid province name (string).
        b.  YYYY is a valid, parsable number representing the year.
        c.  YieldValue is a valid, parsable number representing the yield (it cannot be \"N/A\", missing, or non-numeric).
    *   **Crucially, if ANY of these conditions (a, b, or c) are NOT met for a potential province-year data point, you MUST NOT generate an output object for it.** For example, if processing "Aurora" for year 2005 and the final selected yield value (after croptype prioritization) is "N/A" or missing, then the entire entry for "Aurora, 2005" must be omitted from the output array. Do not create an object like \`{\"province\": \"Aurora\", \"year\": 2005}\` without a valid \`yield\`.
    *   The final output array must consist ONLY of these valid, complete objects. Each object MUST have all three properties: \`province\`, \`year\`, and \`yield\`. Objects missing any of these fields are invalid and must not be included.

Input data:
{{{jsonData}}}

Generate a JSON array of the structured rice yield data. Make sure the output is just the array, without any surrounding text or explanations. Every object in the array must strictly adhere to the defined schema with all required fields (\`province\`, \`year\`, \`yield\`) present and valid. **Do not include empty objects {} or objects missing any of these three required fields in the output array.**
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

