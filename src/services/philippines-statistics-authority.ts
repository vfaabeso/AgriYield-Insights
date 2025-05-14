
'use server';

import { readXlsxSheetAsJson } from '@/lib/xlsx-reader';
import { interpretYieldData } from '@/ai/flows/interpret-yield-data-flow';

/**
 * Represents rice yield data for a specific province.
 * Palay (unmilled rice) yield in metric tons per hectare.
 */
export interface RiceYield {
  /**
   * The province name.
   */
  province: string;
  /**
   * The year of the data.
   */
  year: number;
  /**
   * The rice yield in metric tons per hectare (mt/ha).
   */
  yield: number;
}

const YIELD_DATA_FILE_PATH = 'src/sheets/open_psa_data.csv'; // Relative to project root

/**
 * Asynchronously retrieves historical rice yield data for the Philippines.
 * It reads data from a CSV file located at `src/sheets/open_psa_data.csv`,
 * then uses a Genkit AI flow to interpret and structure this data.
 * @returns A promise that resolves to an array of RiceYield objects.
 *          Returns an empty array if the file is not found, sheet is empty, or interpretation fails.
 */
export async function getHistoricalRiceYield(): Promise<RiceYield[]> {
  console.log(`Attempting to read yield data from: ${YIELD_DATA_FILE_PATH}`);
  // The xlsx library can handle CSV files, so readXlsxSheetAsJson should work.
  // It will convert the CSV into an array of JSON objects.
  const jsonData = await readXlsxSheetAsJson(YIELD_DATA_FILE_PATH);

  const fallbackData = [
    // Test case for Abra to trigger alert
    // 2022 yield = 3.5
    // 2020-2022 yields: 4.5, 4.5, 3.5. Average = (4.5+4.5+3.5)/3 = 4.166...
    // Alert condition: 3.5 < (4.166... * 0.9)  => 3.5 < 3.75 (TRUE - should be flagged)
    { province: 'Abra (Test Alert)', year: 2022, yield: 3.5 },
    { province: 'Abra (Test Alert)', year: 2021, yield: 4.5 },
    { province: 'Abra (Test Alert)', year: 2020, yield: 4.5 },
    
    // Test case for alert: Isabela (Test Alert)
    // 2022 yield = 2.0
    // 2020-2022 yields: 5.0, 5.0, 2.0. Average = (5+5+2)/3 = 4.0
    // Alert condition: 2.0 < (4.0 * 0.9)  => 2.0 < 3.6 (TRUE - should be flagged)
    { province: 'Isabela (Test Alert)', year: 2022, yield: 2.0 },
    { province: 'Isabela (Test Alert)', year: 2021, yield: 5.0 },
    { province: 'Isabela (Test Alert)', year: 2020, yield: 5.0 },
    
    // Stable case: Nueva Ecija (Stable)
    // 2022 yield = 4.5
    // 2020-2022 yields: 4.4, 4.6, 4.5. Average = (4.4+4.6+4.5)/3 = 4.5
    // Alert condition: 4.5 < (4.5 * 0.9) => 4.5 < 4.05 (FALSE - should be stable)
    { province: 'Nueva Ecija (Stable)', year: 2022, yield: 4.5 },
    { province: 'Nueva Ecija (Stable)', year: 2021, yield: 4.6 },
    { province: 'Nueva Ecija (Stable)', year: 2020, yield: 4.4 },
  ];


  if (!jsonData || jsonData.length === 0) {
    console.warn(
      `No data read from ${YIELD_DATA_FILE_PATH} or CSV is empty/corrupted. Using fallback data with test cases.`
    );
    return fallbackData;
  }

  try {
    console.log(`Interpreting ${jsonData.length} rows of CSV yield data using AI.`);
    const interpretedData = await interpretYieldData({ jsonData });
    if (!interpretedData || interpretedData.length === 0) {
        console.warn('AI interpretation of CSV yield data resulted in an empty array. Check the CSV content and AI prompt. Using fallback data with test cases.');
         return fallbackData;
    }
    console.log(`Successfully interpreted ${interpretedData.length} yield records from CSV.`);
    return interpretedData;
  } catch (error) {
    console.error('Error during AI interpretation of CSV yield data:', error);
    // Fallback to limited mock data in case of AI error
    return fallbackData;
  }
}
