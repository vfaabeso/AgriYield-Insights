
'use server';

import { readXlsxSheetAsJson } from '@/lib/xlsx-reader';
import type { RawConsumptionDataRow, ProvinceConsumptionAnalysis } from '@/types/consumption';

const CONSUMPTION_DATA_FILE_PATH = 'src/sheets/rice_production_consumption.csv';

// Optional: If production data is palay and needs conversion to rice
const PALAY_TO_RICE_CONVERSION_RATE = 0.65; // Standard PhilRice conversion factor

function parseRawConsumptionData(rawData: RawConsumptionDataRow[]): ProvinceConsumptionAnalysis[] {
  const results: ProvinceConsumptionAnalysis[] = [];

  rawData.forEach(row => {
    const province = row.Province;
    const yearStr = row.Year;
    const productionStr = row['Production (mt)'];
    const consumptionStr = row['Consumption (mt)'];

    if (!province || !yearStr || productionStr === undefined || consumptionStr === undefined) {
      console.warn('Skipping row due to missing data:', row);
      return;
    }

    const year = parseInt(String(yearStr), 10);
    let production = parseFloat(String(productionStr).replace(/,/g, ''));
    const consumption = parseFloat(String(consumptionStr).replace(/,/g, ''));

    if (isNaN(year) || isNaN(production) || isNaN(consumption)) {
      console.warn('Skipping row due to invalid numeric data:', row);
      return;
    }
    
    // **IMPORTANT**: Uncomment the next line if 'Production (mt)' in your CSV is for PALAY
    // production = production * PALAY_TO_RICE_CONVERSION_RATE;


    const isShortfall = consumption > production;
    const shortfallAmount = isShortfall ? consumption - production : undefined;

    results.push({
      province,
      year,
      production,
      consumption,
      isShortfall,
      shortfallAmount,
    });
  });

  return results.sort((a,b) => {
    if (a.province < b.province) return -1;
    if (a.province > b.province) return 1;
    return b.year - a.year; // Sort by year descending for each province
  });
}

export async function getConsumptionData(): Promise<ProvinceConsumptionAnalysis[]> {
  console.log(`Attempting to read consumption data from: ${CONSUMPTION_DATA_FILE_PATH}`);
  const rawJsonData = await readXlsxSheetAsJson(CONSUMPTION_DATA_FILE_PATH);

  const fallbackData: ProvinceConsumptionAnalysis[] = [
    { province: 'Test Province A (Shortfall)', year: 2023, production: 100, consumption: 120, isShortfall: true, shortfallAmount: 20 },
    { province: 'Test Province B (Surplus)', year: 2023, production: 150, consumption: 100, isShortfall: false },
  ];

  if (!rawJsonData || rawJsonData.length === 0) {
    console.warn(
      `No data read from ${CONSUMPTION_DATA_FILE_PATH} or CSV is empty. Using fallback data.`
    );
    return fallbackData;
  }

  try {
    // Cast rawJsonData to the expected type for parsing
    const typedRawData = rawJsonData as unknown as RawConsumptionDataRow[];
    const parsedData = parseRawConsumptionData(typedRawData);

    if (!parsedData || parsedData.length === 0) {
      console.warn('Parsing of consumption data resulted in an empty array. Using fallback data.');
      return fallbackData;
    }
    console.log(`Successfully parsed ${parsedData.length} consumption records.`);
    return parsedData;
  } catch (error) {
    console.error('Error during parsing of consumption data:', error);
    return fallbackData;
  }
}
