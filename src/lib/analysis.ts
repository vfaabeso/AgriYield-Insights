
import type { RiceYield } from '@/services/philippines-statistics-authority';

// PhilRice standard conversion rate (approximate)
const PALAY_TO_RICE_CONVERSION_RATE = 0.65;
// Threshold for alert: current yield is below this percentage of historical average
const ALERT_THRESHOLD_PERCENTAGE = 0.8; // 80%

export interface ProvinceYieldAnalysis extends RiceYield {
  averageYield: number; // Overall historical average
  threeYearAverageYield: number; // Average for 2020-2022
  convertedRiceYield: number;
  isBelowThreshold: boolean;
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
 * @param data - Array of RiceYield data.
 * @returns Array of ProvinceYieldAnalysis objects.
 */
export function analyzeYieldData(data: RiceYield[]): ProvinceYieldAnalysis[] {
  if (!data || data.length === 0) {
    return [];
  }

  const averageYields = calculateAverageYields(data);
  const threeYearAverageYields = calculateThreeYearAverageYields(data);
  const latestYear = Math.max(...data.map(item => item.year));

  // Filter for latest year data and perform analysis
  const analysisResults: ProvinceYieldAnalysis[] = data
    .filter(item => item.year === latestYear)
    .map(item => {
      const averageYield = averageYields.get(item.province) ?? 0;
      const threeYearAverageYield = threeYearAverageYields.get(item.province) ?? 0;
      const convertedRiceYield = item.yield * PALAY_TO_RICE_CONVERSION_RATE;
      const isBelowThreshold = item.yield < averageYield * ALERT_THRESHOLD_PERCENTAGE;

      return {
        ...item,
        averageYield,
        threeYearAverageYield,
        convertedRiceYield,
        isBelowThreshold,
      };
    });

  // Ensure all provinces from threeYearAverageYields map are included if not in latestYear data
  // This is less common if latestYear data is comprehensive but good for completeness.
  threeYearAverageYields.forEach((avg3yr, province) => {
    if (!analysisResults.some(ar => ar.province === province)) {
      // Find any record for this province to get some base data, or create a dummy one
      const existingRecord = data.find(d => d.province === province);
      analysisResults.push({
        province: province,
        year: existingRecord?.year || 0, // Or some other default year
        yield: existingRecord?.yield || 0, // Or default yield
        averageYield: averageYields.get(province) ?? 0,
        threeYearAverageYield: avg3yr,
        convertedRiceYield: (existingRecord?.yield || 0) * PALAY_TO_RICE_CONVERSION_RATE,
        isBelowThreshold: (existingRecord?.yield || 0) < (averageYields.get(province) ?? 0) * ALERT_THRESHOLD_PERCENTAGE,
      });
    }
  });


  return analysisResults;
}

/**
 * Formats a number to two decimal places.
 * @param num - The number to format.
 * @returns The formatted number as a string.
 */
export function formatNumber(num: number): string {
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
