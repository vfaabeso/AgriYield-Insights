
/**
 * @fileOverview Zod schemas related to yield analysis for AI flows.
 *
 * - ProvinceYieldAnalysisSchema - Zod schema for ProvinceYieldAnalysis.
 * - ProvinceYieldAnalysisForAI - TypeScript type inferred from ProvinceYieldAnalysisSchema.
 * - RiceYieldSchema - Zod schema for basic RiceYield data.
 */
import {z} from 'genkit';

// This schema should align with the ProvinceYieldAnalysis interface in src/lib/analysis.ts
export const ProvinceYieldAnalysisSchema = z.object({
  province: z.string().describe("The name of the Philippine province."),
  year: z.number().describe("The year of the latest yield data point for this province in the current dataset."),
  yield: z.number().describe("The latest yield value (in mt/ha) for the province, corresponding to the 'year' field."),
  averageYield: z.number().describe("The overall historical average yield for the province across all available years."),
  threeYearAverageYield: z.number().describe("The average yield for the province specifically for the years 2020, 2021, and 2022. This average is based on available data within this three-year period."),
  convertedRiceYield: z.number().describe("The latest yield value converted from palay to rice equivalent. (May not be directly relevant for summary but included for completeness)."),
  isBelowThreshold: z.boolean().describe("Indicates if the province's 2022 yield is more than 10% below its 2020-2022 average yield. True means it's an alert."),
  yield2022: z.number().optional().nullable().describe("The specific yield for the year 2022 for this province. Can be null or undefined if no 2022 data exists or is not applicable for this entry."),
});

export type ProvinceYieldAnalysisForAI = z.infer<typeof ProvinceYieldAnalysisSchema>;

// Schema for basic historical RiceYield data
export const RiceYieldSchema = z.object({
  province: z.string().describe("The name of the Philippine province."),
  year: z.number().describe("The year of the data entry."),
  yield: z.number().describe("The rice yield in metric tons per hectare (mt/ha).")
});

export type RiceYieldForAI = z.infer<typeof RiceYieldSchema>;
