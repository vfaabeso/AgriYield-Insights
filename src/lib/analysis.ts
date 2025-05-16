
import type { RiceYield } from '@/services/philippines-statistics-authority';

// PhilRice standard conversion rate (approximate)
const PALAY_TO_RICE_CONVERSION_RATE = 0.65;
export const PHP_USD_CONVERSION_RATE = 56.00; // Example: 1 USD = 56 PHP

export interface ProvinceYieldAnalysis extends RiceYield {
  averageYield: number; // Overall historical average
  threeYearAverageYield: number; // Average for 2020-2022
  convertedRiceYield: number;
  isBelowThreshold: boolean; // True if 2022 yield < 90% of 2020-2022 average
  yield2022?: number; // Storing 2022 yield explicitly
}

/**
 * Calculates the historical average yield for each province.
 * @param data - Array of RiceYield data.
 * @returns A Map where keys are province names and values are their average yield.
 */
function calculateAverageYields(data: RiceYield[]): Map<string, number> {
  const provinceData = new Map<string, { totalYield: number; count: number }>();

  data.forEach(({ province, yield: yieldValue }) => {
    if (typeof yieldValue === 'number' && isFinite(yieldValue)) {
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
 * Calculates the 3-year average yield (2020-2022) for each province.
 * @param data - Array of RiceYield data.
 * @returns A Map where keys are province names and values are their 3-year average yield.
 */
function calculateThreeYearAverageYields(data: RiceYield[]): Map<string, number> {
  const targetYears = [2020, 2021, 2022];
  const provinceData = new Map<string, { totalYield: number; count: number }>();

  data.forEach(({ province, year, yield: yieldValue }) => {
    if (targetYears.includes(year) && typeof yieldValue === 'number' && isFinite(yieldValue)) {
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

  const allDataByProvince = new Map<string, RiceYield[]>();
  data.forEach(d => {
    if (!allDataByProvince.has(d.province)) {
      allDataByProvince.set(d.province, []);
    }
    allDataByProvince.get(d.province)!.push(d);
  });

  const analysisResults: ProvinceYieldAnalysis[] = [];
  const allProvincesInData = new Set(data.map(item => item.province));

  allProvincesInData.forEach(province => {
    const provinceHistoricalData = allDataByProvince.get(province) || [];
    
    const latestDataForProvince = provinceHistoricalData
      .filter(d => d.year > 0 && typeof d.yield === 'number' && isFinite(d.yield))
      .sort((a, b) => b.year - a.year)[0];

    if (!latestDataForProvince) return;

    const overallAvg = averageYields.get(province) ?? 0;
    const threeYearAvg = threeYearAverageYields.get(province) ?? 0;
    
    const yield2022Entry = provinceHistoricalData.find(d => d.year === 2022 && typeof d.yield === 'number' && isFinite(d.yield));
    const yield2022Value = yield2022Entry?.yield;

    let isBelowAlertThreshold = false;
    if (yield2022Value !== undefined && threeYearAvg > 0) {
      // Alert if 2022 yield is more than 10% lower than the 3-year average (i.e., < 90%)
      isBelowAlertThreshold = yield2022Value < (threeYearAvg * 0.9);
    }

    analysisResults.push({
      province: province,
      year: latestDataForProvince.year,
      yield: latestDataForProvince.yield,
      averageYield: overallAvg,
      threeYearAverageYield: threeYearAvg,
      convertedRiceYield: latestDataForProvince.yield * PALAY_TO_RICE_CONVERSION_RATE,
      isBelowThreshold: isBelowAlertThreshold, // This flag determines the alert status
      yield2022: yield2022Value,
    });
  });
  
  return analysisResults.sort((a,b) => a.province.localeCompare(b.province));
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

/**
 * Formats a value into a readable currency string (e.g., $1.5B or ₱84.0M).
 * @param value - The numerical value.
 * @param currency - The target currency ('USD' or 'PHP').
 * @param conversionRate - The conversion rate from USD to PHP (only used if currency is 'PHP').
 * @returns A formatted string representation of the value.
 */
export function formatDisplayValue(
  value: number,
  currency: 'USD' | 'PHP',
  conversionRate: number = PHP_USD_CONVERSION_RATE
): string {
  let displayValue = value;
  let symbol = '$';

  if (currency === 'PHP') {
    displayValue = value * conversionRate;
    symbol = '₱';
  }

  if (Math.abs(displayValue) >= 1e9) {
    return `${symbol}${(displayValue / 1e9).toFixed(1)}B`;
  }
  if (Math.abs(displayValue) >= 1e6) {
    return `${symbol}${(displayValue / 1e6).toFixed(1)}M`;
  }
  if (Math.abs(displayValue) >= 1e3) {
    return `${symbol}${(displayValue / 1e3).toFixed(1)}K`;
  }
  return `${symbol}${displayValue.toFixed(0)}`;
}

