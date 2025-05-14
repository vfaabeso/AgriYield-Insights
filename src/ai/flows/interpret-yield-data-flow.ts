
'use server';
/**
 * @fileOverview A Genkit flow to interpret rice yield data from XLSX (JSON format).
 *
 * - interpretYieldData - A function that takes raw JSON data from an XLSX sheet and transforms it into structured RiceYield data.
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
      'An array of objects, where each object represents a row from the XLSX sheet. Keys are column headers.'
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
  prompt: `You are a data processing expert. Your task is to interpret JSON data, originally from an XLSX file, and transform it into a structured format for agricultural analysis.
The input is an array of objects, where each object represents a row from the sheet, and the keys are column headers.
The data pertains to rice yield in various provinces of the Philippines over several years.

Identify the following pieces of information for each record:
1.  **Province Name**: Look for a column that clearly indicates the name of a Philippine province (e.g., "Province", "Region", "Area", "Province Name").
2.  **Year**: Look for a column that represents the year of the data (e.g., "Year", "Harvest Year", "Data Year"). This should be a number.
3.  **Yield**: Look for a column that represents the rice yield, typically in metric tons per hectare (mt/ha) (e.g., "Yield", "Yield (mt/ha)", "Production per Hectare"). This should be a number.

Transform the input array into an array of objects, where each object has the following structure:
{
  "province": "string (the identified province name)",
  "year": "number (the identified year)",
  "yield": "number (the identified yield value)"
}

Handle potential inconsistencies:
- If a column name is slightly different but clearly refers to province, year, or yield, correctly map it.
- Ensure that 'year' and 'yield' are numbers. If a value is non-numeric (e.g. a string like "2,023" or "5.5 mt"), parse it into a number. If parsing is truly not possible for year or yield, you may omit that specific field or, if critical, the entire record if essential fields are missing or invalid. Prefer to keep records if province is identifiable.
- The primary goal is to extract as much valid, structured data as possible. Convert numeric strings to numbers.

Input data:
{{{jsonData jsonData}}}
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
