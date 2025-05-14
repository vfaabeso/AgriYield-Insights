
'use server';
/**
 * @fileOverview A Genkit flow to interpret rice trade data from XLSX (JSON format).
 *
 * - interpretTradeData - A function that takes raw JSON data from an XLSX sheet and transforms it into structured RiceTradeData.
 * - InterpretTradeDataInput - The input type for the interpretTradeData function.
 * - InterpretTradeDataOutput - The return type for the interpretTradeData function (RiceTradeData[]).
 */

import {ai} from '@/ai/ai-instance';
import type { RiceTradeData } from '@/services/oec';
import {z} from 'genkit';

const InterpretTradeDataInputSchema = z.object({
  jsonData: z
    .array(z.record(z.string().or(z.number()).or(z.boolean()).or(z.null())))
    .describe(
      'An array of objects, where each object represents a row from the XLSX sheet. Keys are column headers.'
    ),
});
export type InterpretTradeDataInput = z.infer<typeof InterpretTradeDataInputSchema>;

// Define the Zod schema for a single RiceTradeData object
const RiceTradeDataSchema = z.object({
  year: z.number().describe('The year of the trade data.'),
  importsValue: z.number().describe('The value of rice imports in USD.'),
  exportsValue: z.number().describe('The value of rice exports in USD.'),
});

// Define the Zod schema for an array of RiceTradeData objects
const InterpretTradeDataOutputSchema = z.array(RiceTradeDataSchema);
export type InterpretTradeDataOutput = z.infer<typeof InterpretTradeDataOutputSchema>;


export async function interpretTradeData(input: InterpretTradeDataInput): Promise<InterpretTradeDataOutput> {
  if (!input.jsonData || input.jsonData.length === 0) {
    return [];
  }
  return interpretTradeDataFlow(input);
}

const tradePrompt = ai.definePrompt({
  name: 'interpretTradeDataPrompt',
  input: {schema: InterpretTradeDataInputSchema},
  output: {schema: InterpretTradeDataOutputSchema},
  prompt: `You are a data processing expert. Your task is to interpret JSON data, originally from an XLSX file, and transform it into a structured format for agricultural trade analysis.
The input is an array of objects, where each object represents a row from the sheet, and the keys are column headers.
The data pertains to rice trade (imports and exports) for the Philippines over several years.

Identify the following pieces of information for each record:
1.  **Year**: Look for a column that represents the year of the data (e.g., "Year", "Trade Year", "Period"). This should be a number.
2.  **Imports Value**: Look for a column that represents the value of rice imports in USD (e.g., "Imports", "Import Value (USD)", "Total Imports"). This should be a number.
3.  **Exports Value**: Look for a column that represents the value of rice exports in USD (e.g., "Exports", "Export Value (USD)", "Total Exports"). This should be a number.

Transform the input array into an array of objects, where each object has the following structure:
{
  "year": "number (the identified year)",
  "importsValue": "number (the identified imports value in USD)",
  "exportsValue": "number (the identified exports value in USD)"
}

Handle potential inconsistencies:
- If a column name is slightly different but clearly refers to year, imports value, or exports value, correctly map it.
- Ensure that 'year', 'importsValue', and 'exportsValue' are numbers. If a value is non-numeric (e.g. a string like "2,023" or "$1.5M"), parse it into a number. For currency values, extract the numerical part (e.g., "1,500,000" from "$1.5M"). If parsing is truly not possible, you may omit that specific field or, if critical, the entire record if essential fields are missing or invalid.
- The primary goal is to extract as much valid, structured data as possible. Convert numeric strings to numbers.

Input data:
{{{jsonData}}}
`,
});

const interpretTradeDataFlow = ai.defineFlow(
  {
    name: 'interpretTradeDataFlow',
    inputSchema: InterpretTradeDataInputSchema,
    outputSchema: InterpretTradeDataOutputSchema,
  },
  async (input) => {
    try {
      const {output} = await tradePrompt(input);
      return output || []; // Return an empty array if output is null/undefined
    } catch (flowError: any) {
      console.error(
        `Error within interpretTradeDataFlow execution for prompt "${tradePrompt.name}":`,
        flowError.message || flowError,
        flowError.stack
      );
      return []; // Return empty array on error
    }
  }
);
