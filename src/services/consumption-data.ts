
'use server';

import { readXlsxSheetAsJson } from '@/lib/xlsx-reader';
import type { RawConsumptionDataRow, RegionConsumptionAnalysis, HistoricalConsumptionRecord } from '@/types/consumption';

const CONSUMPTION_DATA_FILE_PATH = 'src/sheets/rice_production_consumption.csv';

// Regex to extract year and value from column headers
const productionPattern = /(\d{4}) - Volume of Production \(mt\)/;
const consumptionPattern = /(\d{4}) - Consumption \(mt\)/;

function parseRawConsumptionData(rawData: RawConsumptionDataRow[]): RegionConsumptionAnalysis[] {
  const regionYearlyData = new Map<string, Map<number, { production?: number; consumption?: number }>>();

  if (rawData.length > 0) {
    console.log('Keys from the first data row of consumption data:', Object.keys(rawData[0]));
  }

  let skippedRowCount = 0;

  rawData.forEach((row) => {
    // The first key in the row object is assumed to be "Region"
    // This is fragile and depends on CSV to JSON conversion order, but typical for simple CSVs.
    // A more robust way would be to explicitly look for a key named "Region".
    const regionKey = Object.keys(row)[0];
    let regionName = String(row[regionKey]).trim();
    
    if (!regionName || regionName.toUpperCase() === 'TOTAL') {
      skippedRowCount++;
      return;
    }

    if (!regionYearlyData.has(regionName)) {
      regionYearlyData.set(regionName, new Map());
    }
    const yearMap = regionYearlyData.get(regionName)!;

    for (const key in row) {
      if (key === regionKey) continue; // Skip the Region key itself

      const productionMatch = key.match(productionPattern);
      const consumptionMatch = key.match(consumptionPattern);
      let year: number | undefined = undefined;
      let valueStr: string | number | undefined = row[key];
      let valueNum: number | undefined = undefined;

      if (typeof valueStr === 'string') {
          const cleanedStr = valueStr.trim().toLowerCase();
          if (cleanedStr === "n/a" || cleanedStr === "-" || cleanedStr === "" || cleanedStr === "na") {
              valueNum = undefined;
          } else {
              const parsed = parseFloat(cleanedStr.replace(/,/g, ''));
              if (!isNaN(parsed) && isFinite(parsed)) {
                  valueNum = parsed;
              }
          }
      } else if (typeof valueStr === 'number' && !isNaN(valueStr) && isFinite(valueStr)) {
          valueNum = valueStr;
      }


      if (productionMatch && productionMatch[1] && valueNum !== undefined) {
        year = parseInt(productionMatch[1], 10);
        if (!yearMap.has(year)) yearMap.set(year, {});
        yearMap.get(year)!.production = valueNum;
      } else if (consumptionMatch && consumptionMatch[1] && valueNum !== undefined) {
        year = parseInt(consumptionMatch[1], 10);
        if (!yearMap.has(year)) yearMap.set(year, {});
        yearMap.get(year)!.consumption = valueNum;
      }
    }
  });
  
  if (rawData.length > 0 && skippedRowCount === rawData.length) {
    console.warn('All rows were skipped during consumption data parsing (e.g., only TOTAL row or no region names). Please check CSV structure and first column header.');
  } else if (skippedRowCount > 0) {
    console.log(`Skipped ${skippedRowCount} out of ${rawData.length} rows (e.g. TOTAL row).`);
  }


  const results: RegionConsumptionAnalysis[] = [];
  regionYearlyData.forEach((yearMap, region) => {
    const historicalRecords: HistoricalConsumptionRecord[] = [];
    const years = Array.from(yearMap.keys()).sort((a, b) => b - a); // Sort years descending for latest

    years.forEach(year => {
      const data = yearMap.get(year)!;
      // Only add if both production and consumption are present for that year
      if (data.production !== undefined && data.consumption !== undefined) {
        historicalRecords.push({
          year,
          production: data.production,
          consumption: data.consumption,
          surplusDeficit: data.production - data.consumption,
        });
      }
    });

    if (historicalRecords.length === 0) return; // Skip region if no complete yearly data

    // Sort historicalRecords by year ascending for sparkline
    const sortedHistoricalRecordsForSparkline = [...historicalRecords].sort((a,b) => a.year - b.year);
    
    const analysis: RegionConsumptionAnalysis = {
      region,
      historicalRecords: sortedHistoricalRecordsForSparkline,
      latestYearData: undefined,
      yearMinus1Data: undefined,
      yearMinus2Data: undefined,
    };

    // historicalRecords is already sorted descending by year here
    if (historicalRecords.length > 0) {
      const latest = historicalRecords[0];
      analysis.latestYearData = {
        year: latest.year,
        production: latest.production,
        consumption: latest.consumption,
        isShortfall: latest.consumption > latest.production,
        shortfallAmount: latest.consumption > latest.production ? latest.consumption - latest.production : undefined,
      };
    }
    if (historicalRecords.length > 1) {
      const yearMinus1 = historicalRecords[1];
      analysis.yearMinus1Data = {
        year: yearMinus1.year,
        production: yearMinus1.production,
        consumption: yearMinus1.consumption,
        isShortfall: yearMinus1.consumption > yearMinus1.production, // Calculate for year-1
        shortfallAmount: yearMinus1.consumption > yearMinus1.production ? yearMinus1.consumption - yearMinus1.production : undefined, // Calculate for year-1
      };
    }
    if (historicalRecords.length > 2) {
      const yearMinus2 = historicalRecords[2];
      analysis.yearMinus2Data = {
        year: yearMinus2.year,
        production: yearMinus2.production,
        consumption: yearMinus2.consumption,
        isShortfall: yearMinus2.consumption > yearMinus2.production, // Calculate for year-2
        shortfallAmount: yearMinus2.consumption > yearMinus2.production ? yearMinus2.consumption - yearMinus2.production : undefined, // Calculate for year-2
      };
    }
    results.push(analysis);
  });

  return results.sort((a, b) => a.region.localeCompare(b.region));
}

export async function getConsumptionData(): Promise<RegionConsumptionAnalysis[]> {
  console.log(`Attempting to read consumption data from: ${CONSUMPTION_DATA_FILE_PATH}`);
  // readXlsxSheetAsJson can handle CSVs, it converts them to JSON internally.
  const rawJsonData = await readXlsxSheetAsJson(CONSUMPTION_DATA_FILE_PATH) as RawConsumptionDataRow[];


  const fallbackData: RegionConsumptionAnalysis[] = [
    {
      region: 'Test Region A (Shortfall)',
      latestYearData: { year: 2023, production: 100000, consumption: 120000, isShortfall: true, shortfallAmount: 20000 },
      yearMinus1Data: { year: 2022, production: 90000, consumption: 110000, isShortfall: true, shortfallAmount: 20000 },
      yearMinus2Data: { year: 2021, production: 80000, consumption: 100000, isShortfall: true, shortfallAmount: 20000 },
      historicalRecords: [
        { year: 2021, production: 80000, consumption: 100000, surplusDeficit: -20000 },
        { year: 2022, production: 90000, consumption: 110000, surplusDeficit: -20000 },
        { year: 2023, production: 100000, consumption: 120000, surplusDeficit: -20000 },
      ],
    },
    {
      region: 'Test Region B (Surplus)',
      latestYearData: { year: 2023, production: 150000, consumption: 100000, isShortfall: false, shortfallAmount: undefined },
      yearMinus1Data: { year: 2022, production: 160000, consumption: 90000, isShortfall: false, shortfallAmount: undefined },
      yearMinus2Data: { year: 2021, production: 140000, consumption: 95000, isShortfall: false, shortfallAmount: undefined },
      historicalRecords: [
        { year: 2021, production: 140000, consumption: 95000, surplusDeficit: 45000 },
        { year: 2022, production: 160000, consumption: 90000, surplusDeficit: 70000 },
        { year: 2023, production: 150000, consumption: 100000, surplusDeficit: 50000 },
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
    const parsedData = parseRawConsumptionData(rawJsonData);

    if (!parsedData || parsedData.length === 0) {
      console.warn('Parsing of consumption data resulted in an empty array. Check CSV format and column names. Using fallback data.');
      return fallbackData;
    }
    console.log(`Successfully parsed ${parsedData.length} region consumption analysis records.`);
    return parsedData;
  } catch (error) {
    console.error('Error during parsing of consumption data:', error);
    return fallbackData;
  }
}
