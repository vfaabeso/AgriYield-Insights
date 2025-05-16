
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

export interface ProvinceConsumptionAnalysis {
  province: string;
  year: number;
  production: number;
  consumption: number;
  isShortfall: boolean; // True if consumption > production
  shortfallAmount?: number; // Optional: to show by how much consumption exceeds production
}
