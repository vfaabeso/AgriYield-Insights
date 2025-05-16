
'use server';

import { readXlsxSheetAsJson } from '@/lib/xlsx-reader';
import type { RawConsumptionDataRow, ProvinceConsumptionAnalysis, HistoricalConsumptionRecord } from '@/types/consumption';

const CONSUMPTION_DATA_FILE_PATH = 'src/sheets/rice_production_consumption.csv';

// Optional: If production data is palay and needs conversion to rice
// const PALAY_TO_RICE_CONVERSION_RATE = 0.65; // Standard PhilRice conversion factor

function parseRawConsumptionData(rawData: RawConsumptionDataRow[]): ProvinceConsumptionAnalysis[] {
  const provinceDataMap = new Map<string, HistoricalConsumptionRecord[]>();

  if (rawData.length > 0) {
    console.log('Keys from the first row of consumption data:', Object.keys(rawData[0]));
  }

  let skippedRowCount = 0;
  rawData.forEach((row, index) => {
    const provinceNameInput = row.Province;
    const yearStr = row.Year;
    // Ensure you use the exact column names as they appear in your CSV after being read by xlsx library
    // Common variations might be 'Production(mt)' or 'Consumption(mt)' if spaces are removed by the library
    const productionStr = row['Production (mt)'];
    const consumptionStr = row['Consumption (mt)'];

    if (!provinceNameInput || !yearStr || productionStr === undefined || consumptionStr === undefined) {
      // console.warn(`Skipping row ${index + 1} due to missing critical data (Province, Year, Production, or Consumption):`, row);
      skippedRowCount++;
      return;
    }
    
    const provinceName = String(provinceNameInput).trim(); // Trim province name

    const year = parseInt(String(yearStr), 10);
    const production = parseFloat(String(productionStr).replace(/,/g, ''));
    const consumption = parseFloat(String(consumptionStr).replace(/,/g, ''));

    if (isNaN(year) || isNaN(production) || isNaN(consumption)) {
      // console.warn(`Skipping row ${index + 1} due to invalid numeric data (Year, Production, or Consumption):`, row);
      skippedRowCount++;
      return;
    }

    let actualProduction = production; // Assuming production is already in rice equivalent
    // If 'Production (mt)' in your CSV is for PALAY and needs conversion:
    // actualProduction = production * PALAY_TO_RICE_CONVERSION_RATE;

    const record: HistoricalConsumptionRecord = {
      year,
      production: actualProduction,
      consumption,
      surplusDeficit: actualProduction - consumption,
    };

    if (!provinceDataMap.has(provinceName)) {
      provinceDataMap.set(provinceName, []);
    }
    provinceDataMap.get(provinceName)!.push(record);
  });

  if (rawData.length > 0 && skippedRowCount === rawData.length) {
    console.warn('All rows were skipped during consumption data parsing. Please check CSV column names and data formats.');
  } else if (skippedRowCount > 0) {
    console.log(`Skipped ${skippedRowCount} out of ${rawData.length} rows during consumption data parsing due to missing or invalid data.`);
  }


  const results: ProvinceConsumptionAnalysis[] = [];

  provinceDataMap.forEach((records, province) => {
    // Sort records by year descending to easily find latest, year-1, year-2
    const sortedRecords = records.sort((a, b) => b.year - a.year);

    const analysis: ProvinceConsumptionAnalysis = {
      province,
      historicalRecords: records.sort((a,b) => a.year - b.year), // For sparkline, sort ascending by year
      latestYearData: undefined,
      yearMinus1Data: undefined,
      yearMinus2Data: undefined,
    };

    if (sortedRecords.length > 0) {
      const latest = sortedRecords[0];
      analysis.latestYearData = {
        year: latest.year,
        production: latest.production,
        consumption: latest.consumption,
        isShortfall: latest.consumption > latest.production,
        shortfallAmount: latest.consumption > latest.production ? latest.consumption - latest.production : undefined,
      };
    }
    if (sortedRecords.length > 1) {
      const yearMinus1 = sortedRecords[1];
      analysis.yearMinus1Data = {
        year: yearMinus1.year,
        production: yearMinus1.production,
        consumption: yearMinus1.consumption,
      };
    }
    if (sortedRecords.length > 2) {
      const yearMinus2 = sortedRecords[2];
      analysis.yearMinus2Data = {
        year: yearMinus2.year,
        production: yearMinus2.production,
        consumption: yearMinus2.consumption,
      };
    }
    results.push(analysis);
  });

  return results.sort((a, b) => a.province.localeCompare(b.province));
}

export async function getConsumptionData(): Promise<ProvinceConsumptionAnalysis[]> {
  console.log(`Attempting to read consumption data from: ${CONSUMPTION_DATA_FILE_PATH}`);
  const rawJsonData = await readXlsxSheetAsJson(CONSUMPTION_DATA_FILE_PATH);

  const fallbackData: ProvinceConsumptionAnalysis[] = [
    {
      province: 'Test Province A (Shortfall)',
      latestYearData: { year: 2023, production: 100, consumption: 120, isShortfall: true, shortfallAmount: 20 },
      yearMinus1Data: { year: 2022, production: 90, consumption: 110 },
      yearMinus2Data: { year: 2021, production: 80, consumption: 100 },
      historicalRecords: [
        { year: 2021, production: 80, consumption: 100, surplusDeficit: -20 },
        { year: 2022, production: 90, consumption: 110, surplusDeficit: -20 },
        { year: 2023, production: 100, consumption: 120, surplusDeficit: -20 },
      ],
    },
    {
      province: 'Test Province B (Surplus)',
      latestYearData: { year: 2023, production: 150, consumption: 100, isShortfall: false },
      yearMinus1Data: { year: 2022, production: 160, consumption: 90 },
      yearMinus2Data: { year: 2021, production: 140, consumption: 95 },
      historicalRecords: [
        { year: 2021, production: 140, consumption: 95, surplusDeficit: 45 },
        { year: 2022, production: 160, consumption: 90, surplusDeficit: 70 },
        { year: 2023, production: 150, consumption: 100, surplusDeficit: 50 },
      ],
    },
  ];

  if (!rawJsonData || rawJsonData.length === 0) {
    console.warn(
      `No data read from ${CONSUMPTION_DATA_FILE_PATH} or CSV is empty. Using fallback data.`
    );
    return fallbackData;
  }

  try {
    // The readXlsxSheetAsJson already returns Record<string, any>[], so this cast is mostly for type safety.
    const typedRawData = rawJsonData as RawConsumptionDataRow[];
    const parsedData = parseRawConsumptionData(typedRawData);

    if (!parsedData || parsedData.length === 0) {
      console.warn('Parsing of consumption data resulted in an empty array. Using fallback data.');
      return fallbackData;
    }
    console.log(`Successfully parsed ${parsedData.length} consumption analysis records.`);
    return parsedData;
  } catch (error) {
    console.error('Error during parsing of consumption data:', error);
    return fallbackData;
  }
}

