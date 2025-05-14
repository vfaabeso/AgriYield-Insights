
import type { RiceYield } from '@/services/philippines-statistics-authority';

// PhilRice standard conversion rate (approximate)
const PALAY_TO_RICE_CONVERSION_RATE = 0.65;
// Note: ALERT_THRESHOLD_PERCENTAGE (0.8) is not directly used for the primary `isBelowThreshold` calculation anymore,
// which now uses a 0.9 factor (i.e., 10% drop from 3-year average) based on 2022 yield.
// It's kept here in case it's used elsewhere or for future reference.
const ALERT_THRESHOLD_PERCENTAGE = 0.8; 

export interface ProvinceYieldAnalysis extends RiceYield {
  averageYield: number; // Overall historical average
  threeYearAverageYield: number; // Average for 2020-2022
  convertedRiceYield: number;
  isBelowThreshold: boolean; // True if 2022 yield < 90% of 2020-2022 average
  yield2022?: number; // Storing 2022 yield explicitly for clarity if needed
}

/**
 * Calculates the historical average yield for each province.
 * @param data - Array of RiceYield data.
 * @returns A Map where keys are province names and values are their average yield.
 */
function calculateAverageYields(data: RiceYield[]): Map<string, number> {
  const provinceData = new Map<string, { totalYield: number; count: number }>();

  data.forEach(({ province, yield: yieldValue }) => {
    const current = provinceData.get(province) || { totalYield: 0, count: 0 };
    current.totalYield += yieldValue;
    current.count += 1;
    provinceData.set(province, current);
  });

  const averages = new Map<string, number>();
  provinceData.forEach((data, province) => {
    averages.set(province, data.totalYield / data.count);
  });

  return averages;
}

/**
 * Calculates the 3-year average yield (2020-2022) for each province.
 * @param data - Array of RiceYield data.
 * @returns A Map where keys are province names and values are their 3-year average yield.
 */
function calculateThreeYearAverageYields(data: RiceYield[]): Map<string, number> {
  const targetYears = [2020, 2021, 2022];
  const provinceData = new Map<string, { totalYield: number; count: number }>();

  data.forEach(({ province, year, yield: yieldValue }) => {
    if (targetYears.includes(year)) {
      const current = provinceData.get(province) || { totalYield: 0, count: 0 };
      current.totalYield += yieldValue;
      current.count += 1;
      provinceData.set(province, current);
    }
  });

  const averages = new Map<string, number>();
  provinceData.forEach((data, province) => {
    averages.set(province, data.count > 0 ? data.totalYield / data.count : 0);
  });
  return averages;
}


/**
 * Analyzes rice yield data, calculating averages, converted yield, and alert status.
 * Alert status (isBelowThreshold) is true if 2022 yield is < 90% of the 2020-2022 average yield.
 * @param data - Array of RiceYield data.
 * @returns Array of ProvinceYieldAnalysis objects.
 */
export function analyzeYieldData(data: RiceYield[]): ProvinceYieldAnalysis[] {
  if (!data || data.length === 0) {
    return [];
  }

  const averageYields = calculateAverageYields(data); // Overall historical average
  const threeYearAverageYields = calculateThreeYearAverageYields(data); // 2020-2022 average
  const latestYear = Math.max(...data.map(item => item.year).filter(year => isFinite(year)), 0);

  // Store all historical data in a map by province for easier lookup
  const allDataByProvince = new Map<string, RiceYield[]>();
  data.forEach(d => {
    if (!allDataByProvince.has(d.province)) {
      allDataByProvince.set(d.province, []);
    }
    allDataByProvince.get(d.province)!.push(d);
  });

  const analysisResults: ProvinceYieldAnalysis[] = [];
  const processedProvinces = new Set<string>();

  // Iterate over all provinces found in the dataset to ensure comprehensive coverage
  const allProvincesInData = new Set(data.map(item => item.province));

  allProvincesInData.forEach(province => {
    const provinceHistoricalData = allDataByProvince.get(province) || [];
    
    // Determine the latest available data point for the province
    const latestDataForProvince = provinceHistoricalData
      .filter(d => d.year > 0 && isFinite(d.yield)) // Ensure year and yield are valid
      .sort((a, b) => b.year - a.year)[0];

    // If no valid latest data, skip (though this shouldn't happen if province is in allProvincesInData)
    if (!latestDataForProvince) return;

    const overallAvg = averageYields.get(province) ?? 0;
    const threeYearAvg = threeYearAverageYields.get(province) ?? 0;
    
    const yield2022Entry = provinceHistoricalData.find(d => d.year === 2022 && isFinite(d.yield));
    const yield2022Value = yield2022Entry?.yield;

    let isBelowNewThreshold = false;
    if (yield2022Value !== undefined && threeYearAvg > 0) {
      // Alert if 2022 yield is more than 10% lower than the 3-year average (i.e., < 90%)
      isBelowNewThreshold = yield2022Value < (threeYearAvg * 0.9);
    }

    analysisResults.push({
      province: province,
      year: latestDataForProvince.year, // Year of the latest available data for this province
      yield: latestDataForProvince.yield, // Yield of the latest available data
      averageYield: overallAvg,
      threeYearAverageYield: threeYearAvg,
      convertedRiceYield: latestDataForProvince.yield * PALAY_TO_RICE_CONVERSION_RATE,
      isBelowThreshold: isBelowNewThreshold,
      yield2022: yield2022Value, // Store 2022 yield for potential display or further use
    });
    processedProvinces.add(province);
  });
  
  return analysisResults;
}

/**
 * Formats a number to two decimal places. Returns 'N/A' if input is not a valid number.
 * @param num - The number to format.
 * @returns The formatted number as a string, or 'N/A'.
 */
export function formatNumber(num: number | undefined | null): string {
    if (typeof num !== 'number' || isNaN(num)) {
        return 'N/A';
    }
    return num.toFixed(2);
}

/**
 * Formats a large number (USD value) into a readable string (e.g., $1.5B).
 * @param value - The numerical value in USD.
 * @returns A formatted string representation of the value.
 */
export function formatCurrency(value: number): string {
    if (value >= 1e9) {
      return `$${(value / 1e9).toFixed(1)}B`;
    }
    if (value >= 1e6) {
      return `$${(value / 1e6).toFixed(1)}M`;
    }
    if (value >= 1e3) {
      return `$${(value / 1e3).toFixed(1)}K`;
    }
    return `$${value.toFixed(0)}`;
}
