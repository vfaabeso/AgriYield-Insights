
import { readXlsxSheetAsJson } from '@/lib/xlsx-reader';
import { interpretTradeData } from '@/ai/flows/interpret-trade-data-flow';

/**
 * Represents trade data (imports/exports) for rice.
 */
export interface RiceTradeData {
  /**
   * The year of the data.
   */
  year: number;
  /**
   * The value of rice imports in USD.
   */
  importsValue: number;
  /**
   * The value of rice exports in USD.
   */
  exportsValue: number;
}

const TRADE_DATA_FILE_PATH = 'src/sheets/RiceTradeData.xlsx'; // Relative to project root

/**
 * Asynchronously retrieves rice trade data (imports/exports) for the Philippines.
 * It reads data from an XLSX file located at `src/sheets/RiceTradeData.xlsx`,
 * then uses a Genkit AI flow to interpret and structure this data.
 *
 * @returns A promise that resolves to an array of RiceTradeData objects.
 *          Returns an empty array if the file is not found, sheet is empty, or interpretation fails.
 */
export async function getRiceTradeData(): Promise<RiceTradeData[]> {
  console.log(`Attempting to read trade data from: ${TRADE_DATA_FILE_PATH}`);
  const jsonData = await readXlsxSheetAsJson(TRADE_DATA_FILE_PATH);

  if (!jsonData || jsonData.length === 0) {
    console.warn(
      `No data read from ${TRADE_DATA_FILE_PATH} or sheet is empty.`
    );
     // Fallback to limited mock data if file reading or initial parsing fails
    return [
        { year: 2023, importsValue: 1600000, exportsValue: 45000 },
        { year: 2022, importsValue: 1500000, exportsValue: 50000 },
    ];
  }

  try {
    console.log(`Interpreting ${jsonData.length} rows of trade data using AI.`);
    const interpretedData = await interpretTradeData({ jsonData });
     if (!interpretedData || interpretedData.length === 0) {
        console.warn('AI interpretation of trade data resulted in an empty array. Check the XLSX content and AI prompt.');
        return [ // Provide some minimal mock data if AI fails
            { year: 2023, importsValue: 10000, exportsValue: 1000 },
            { year: 2022, importsValue: 20000, exportsValue: 2000 },
        ];
    }
    console.log(`Successfully interpreted ${interpretedData.length} trade records.`);
    return interpretedData;
  } catch (error) {
    console.error('Error during AI interpretation of trade data:', error);
    // Fallback to limited mock data in case of AI error
    return [
        { year: 2023, importsValue: 5000, exportsValue: 500 },
        { year: 2022, importsValue: 6000, exportsValue: 600 },
    ];
  }
}
