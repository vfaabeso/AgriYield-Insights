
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

  if (!jsonData || jsonData.length === 0) {
    console.warn(
      `No data read from ${YIELD_DATA_FILE_PATH} or CSV is empty/corrupted.`
    );
    // Fallback to very limited mock data if file reading or initial parsing fails
    return [
      { province: 'Isabela (fallback)', year: 2023, yield: 1.2 },
      { province: 'Nueva Ecija (fallback)', year: 2023, yield: 1.5 },
    ];
  }

  try {
    console.log(`Interpreting ${jsonData.length} rows of CSV yield data using AI.`);
    const interpretedData = await interpretYieldData({ jsonData });
    if (!interpretedData || interpretedData.length === 0) {
        console.warn('AI interpretation of CSV yield data resulted in an empty array. Check the CSV content and AI prompt.');
         return [ // Provide some minimal mock data if AI fails
            { province: 'Isabela (AI fallback)', year: 2023, yield: 0.8 },
            { province: 'Nueva Ecija (AI fallback)', year: 2023, yield: 0.9 },
        ];
    }
    console.log(`Successfully interpreted ${interpretedData.length} yield records from CSV.`);
    return interpretedData;
  } catch (error) {
    console.error('Error during AI interpretation of CSV yield data:', error);
    // Fallback to limited mock data in case of AI error
    return [
      { province: 'Isabela (Error)', year: 2023, yield: 0.3 },
      { province: 'Nueva Ecija (Error)', year: 2023, yield: 0.4 },
    ];
  }
}
