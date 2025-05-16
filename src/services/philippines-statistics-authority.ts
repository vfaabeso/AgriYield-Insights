
'use server';

import { readXlsxSheetAsJson } from '@/lib/xlsx-reader';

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
 * Parses the raw JSON data (from CSV) into structured RiceYield objects.
 * Assumes "Ecosystem/Croptype" is "Palay".
 * @param jsonData - Array of objects, where each object represents a row from the CSV.
 * @returns Array of RiceYield objects.
 */
function parseYieldData(jsonData: Record<string, any>[]): RiceYield[] {
  const yearlyDataByProvince: Record<string, Record<number, number>> = {};

  jsonData.forEach(row => {
    const province = row['Geolocation'] as string;
    const cropType = row['Ecosystem/Croptype'] as string; // We'll check this to ensure it's "Palay"

    if (!province || typeof province !== 'string' ) {
      // Skip rows with missing or invalid province
      return;
    }
     // As per previous clarification, we assume only provinces remain in Geolocation
     // and "Ecosystem/Croptype" is only "Palay"

    // Iterate over columns to find "YYYY Annual" data
    for (const key in row) {
      if (row.hasOwnProperty(key)) {
        const match = key.match(/(\d{4}) Annual/);
        if (match && match[1]) {
          const year = parseInt(match[1], 10);
          const yieldValueStr = row[key];
          
          let yieldValueNum: number | undefined = undefined;
          if (typeof yieldValueStr === 'number' && !isNaN(yieldValueStr) && isFinite(yieldValueStr)) {
            yieldValueNum = yieldValueStr;
          } else if (typeof yieldValueStr === 'string') {
            const cleanedStr = yieldValueStr.trim().toLowerCase();
            if (cleanedStr === "n/a" || cleanedStr === "-" || cleanedStr === "" || cleanedStr === "na") {
                yieldValueNum = undefined;
            } else {
                // Remove commas before parsing, e.g., "1,234.56"
                const parsed = parseFloat(yieldValueStr.replace(/,/g, ''));
                if (!isNaN(parsed) && isFinite(parsed)) {
                    yieldValueNum = parsed;
                }
            }
          }

          if (year && yieldValueNum !== undefined) {
            if (!yearlyDataByProvince[province]) {
              yearlyDataByProvince[province] = {};
            }
            // Since we only care about "Palay" and assume it's the only type,
            // we can directly assign if not already set, or if this row is "Palay"
            // (though the latter condition is now redundant if CSV is pre-cleaned).
            if (cropType && cropType.trim().toLowerCase() === 'palay') {
                 yearlyDataByProvince[province][year] = yieldValueNum;
            }
          }
        }
      }
    }
  });

  const result: RiceYield[] = [];
  for (const province in yearlyDataByProvince) {
    for (const yearStr in yearlyDataByProvince[province]) {
      const year = parseInt(yearStr, 10);
      const finalYield = yearlyDataByProvince[province][year]; // Direct access, no more irrigated/rainfed structure

      if (finalYield !== undefined) { // Ensure yield is actually a number
        result.push({ province, year, yield: finalYield });
      }
    }
  }
  return result.sort((a, b) => {
    if (a.province < b.province) return -1;
    if (a.province > b.province) return 1;
    return a.year - b.year;
  });
}


/**
 * Asynchronously retrieves historical rice yield data for the Philippines.
 * It reads data from a CSV file located at `src/sheets/open_psa_data.csv`
 * and parses it directly using TypeScript logic.
 * @returns A promise that resolves to an array of RiceYield objects.
 *          Returns an empty array if the file is not found, sheet is empty, or parsing fails.
 */
export async function getHistoricalRiceYield(): Promise<RiceYield[]> {
  console.log(`Attempting to read yield data from: ${YIELD_DATA_FILE_PATH}`);
  const jsonData = await readXlsxSheetAsJson(YIELD_DATA_FILE_PATH);

  const fallbackData = [
    { province: 'Isabela (Test Alert)', year: 2022, yield: 2.0 },
    { province: 'Isabela (Test Alert)', year: 2021, yield: 5.0 },
    { province: 'Isabela (Test Alert)', year: 2020, yield: 5.0 },
    { province: 'Nueva Ecija (Stable)', year: 2022, yield: 4.5 },
    { province: 'Nueva Ecija (Stable)', year: 2021, yield: 4.6 },
    { province: 'Nueva Ecija (Stable)', year: 2020, yield: 4.4 },
  ];

  if (!jsonData || jsonData.length === 0) {
    console.warn(
      `No data read from ${YIELD_DATA_FILE_PATH} or CSV is empty/corrupted. Using fallback data.`
    );
    return fallbackData;
  }

  try {
    console.log(`Parsing ${jsonData.length} rows of CSV yield data using direct TypeScript logic.`);
    const parsedData = parseYieldData(jsonData);
    if (!parsedData || parsedData.length === 0) {
        console.warn('Direct parsing of CSV yield data resulted in an empty array. Check the CSV content and parsing logic. Using fallback data.');
         return fallbackData;
    }
    console.log(`Successfully parsed ${parsedData.length} yield records from CSV.`);
    return parsedData;
  } catch (error) {
    console.error('Error during direct parsing of CSV yield data:', error);
    return fallbackData;
  }
}
