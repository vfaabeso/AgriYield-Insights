
/**
 * @fileOverview Defines the TypeScript interfaces for rice production and consumption data.
 */

export interface RawConsumptionDataRow {
  // Assuming these are the exact column names in your CSV. Adjust if necessary.
  Province: string;
  Year: string | number;
  'Production (mt)': string | number; // CSVs often read numbers as strings initially
  'Consumption (mt)': string | number;
  // Add other columns from your CSV if needed for parsing/display
}

export interface HistoricalConsumptionRecord {
  year: number;
  production: number;
  consumption: number;
  surplusDeficit: number; // production - consumption
}

export interface ProvinceConsumptionAnalysis {
  province: string;
  latestYearData?: {
    year: number;
    production: number;
    consumption: number;
    isShortfall: boolean;
    shortfallAmount?: number;
  };
  yearMinus1Data?: {
    year: number;
    production: number;
    consumption: number;
  };
  yearMinus2Data?: {
    year: number;
    production: number;
    consumption: number;
  };
  historicalRecords: HistoricalConsumptionRecord[]; // For the trend graph
}
