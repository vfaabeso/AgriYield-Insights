
/**
 * @fileOverview Defines the TypeScript interfaces for rice production and consumption data.
 */

// Raw row from CSV will have Region and dynamic year-based columns
export interface RawConsumptionDataRow {
  Region: string;
  [key: string]: string | number; // For columns like "2022 - Volume of Production (mt)"
}

export interface HistoricalConsumptionRecord {
  year: number;
  production: number;
  consumption: number;
  surplusDeficit: number; // production - consumption
}

export interface RegionConsumptionAnalysis {
  region: string;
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
