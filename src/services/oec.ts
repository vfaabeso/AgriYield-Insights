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

/**
 * Asynchronously retrieves rice trade data (imports/exports) for the Philippines from the OEC.
 *
 * @returns A promise that resolves to an array of RiceTradeData objects.
 */
export async function getRiceTradeData(): Promise<RiceTradeData[]> {
  // TODO: Implement this by calling the OEC API.
  // Using more comprehensive mock data for demonstration.

  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 50));

  return [
    { year: 2023, importsValue: 1600000000, exportsValue: 45000000 },
    { year: 2022, importsValue: 1500000000, exportsValue: 50000000 },
    { year: 2021, importsValue: 1400000000, exportsValue: 40000000 },
    { year: 2020, importsValue: 1250000000, exportsValue: 35000000 },
    { year: 2019, importsValue: 1300000000, exportsValue: 30000000 },
    { year: 2018, importsValue: 1100000000, exportsValue: 25000000 },
  ];
}

