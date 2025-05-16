/**
 * @fileOverview Zod schemas related to regional consumption analysis for AI flows.
 */
import {z} from 'genkit';

export const HistoricalConsumptionRecordSchema = z.object({
  year: z.number().describe("The year of the data record."),
  production: z.number().describe("The volume of production in metric tons."),
  consumption: z.number().describe("The volume of consumption in metric tons."),
  surplusDeficit: z.number().describe("Calculated as production minus consumption. Positive for surplus, negative for deficit."),
});

export const RegionConsumptionYearDataSchema = z.object({
  year: z.number().describe("The specific year this data pertains to."),
  production: z.number().describe("Production volume in metric tons for this year."),
  consumption: z.number().describe("Consumption volume in metric tons for this year."),
  isShortfall: z.boolean().describe("True if consumption exceeded production for this year."),
  shortfallAmount: z.number().optional().nullable().describe("The amount of shortfall (consumption - production) if isShortfall is true. In metric tons."),
});

export const RegionConsumptionAnalysisSchema = z.object({
  region: z.string().describe("The name of the region."),
  latestYearData: RegionConsumptionYearDataSchema.optional().nullable().describe("Data for the most recent year available for this region."),
  yearMinus1Data: RegionConsumptionYearDataSchema.optional().nullable().describe("Data for the year prior to the latest year."),
  yearMinus2Data: RegionConsumptionYearDataSchema.optional().nullable().describe("Data for two years prior to the latest year."),
  historicalRecords: z.array(HistoricalConsumptionRecordSchema).describe("An array of historical production and consumption records for the region, typically sorted by year for trend analysis."),
});

export type RegionConsumptionAnalysisForAI = z.infer<typeof RegionConsumptionAnalysisSchema>;
export type HistoricalConsumptionRecordForAI = z.infer<typeof HistoricalConsumptionRecordSchema>;
