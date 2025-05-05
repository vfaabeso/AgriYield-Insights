import type { RiceYield } from '@/services/philippines-statistics-authority';

// PhilRice standard conversion rate (approximate)
const PALAY_TO_RICE_CONVERSION_RATE = 0.65;
// Threshold for alert: current yield is below this percentage of historical average
const ALERT_THRESHOLD_PERCENTAGE = 0.8; // 80%

export interface ProvinceYieldAnalysis extends RiceYield {
  averageYield: number;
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
 * Analyzes rice yield data, calculating averages, converted yield, and alert status.
 * @param data - Array of RiceYield data.
 * @returns Array of ProvinceYieldAnalysis objects.
 */
export function analyzeYieldData(data: RiceYield[]): ProvinceYieldAnalysis[] {
  if (!data || data.length === 0) {
    return [];
  }

  const averageYields = calculateAverageYields(data);
  const latestYear = Math.max(...data.map(item => item.year));

  // Filter for latest year data and perform analysis
  const analysisResults: ProvinceYieldAnalysis[] = data
    .filter(item => item.year === latestYear)
    .map(item => {
      const averageYield = averageYields.get(item.province) ?? 0;
      const convertedRiceYield = item.yield * PALAY_TO_RICE_CONVERSION_RATE;
      const isBelowThreshold = item.yield < averageYield * ALERT_THRESHOLD_PERCENTAGE;

      // TODO: Incorporate consumption rate check here
      // For now, the threshold is based purely on historical average.
      // Example: const consumptionRate = getConsumptionRate(item.province);
      // const isBelowConsumption = convertedRiceYield < consumptionRate;
      // const finalIsBelowThreshold = isBelowThreshold || isBelowConsumption;

      return {
        ...item,
        averageYield,
        convertedRiceYield,
        isBelowThreshold, // Replace with finalIsBelowThreshold when consumption is added
      };
    });

  return analysisResults;
}

/**
 * Formats a number to two decimal places.
 * @param num - The number to format.
 * @returns The formatted number as a string.
 */
export function formatNumber(num: number): string {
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
