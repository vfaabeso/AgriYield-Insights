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

/**
 * Asynchronously retrieves historical rice yield data for the Philippines from the PSA.
 * @returns A promise that resolves to an array of RiceYield objects.
 */
export async function getHistoricalRiceYield(): Promise<RiceYield[]> {
  // TODO: Implement this by calling the PSA API.
  // Using more comprehensive mock data for demonstration.

  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 50));

  return [
    // Year 2023 (Latest)
    { province: 'Isabela', year: 2023, yield: 5.2 },
    { province: 'Nueva Ecija', year: 2023, yield: 5.8 },
    { province: 'Pangasinan', year: 2023, yield: 4.9 },
    { province: 'Tarlac', year: 2023, yield: 5.1 },
    { province: 'Iloilo', year: 2023, yield: 4.0 }, // Potentially low
    { province: 'Bukidnon', year: 2023, yield: 4.3 },

    // Year 2022
    { province: 'Isabela', year: 2022, yield: 5.0 },
    { province: 'Nueva Ecija', year: 2022, yield: 5.9 },
    { province: 'Pangasinan', year: 2022, yield: 4.8 },
    { province: 'Tarlac', year: 2022, yield: 5.3 },
    { province: 'Iloilo', year: 2022, yield: 4.5 },
    { province: 'Bukidnon', year: 2022, yield: 4.4 },

     // Year 2021
    { province: 'Isabela', year: 2021, yield: 5.1 },
    { province: 'Nueva Ecija', year: 2021, yield: 5.7 },
    { province: 'Pangasinan', year: 2021, yield: 4.7 },
    { province: 'Tarlac', year: 2021, yield: 5.0 },
    { province: 'Iloilo', year: 2021, yield: 4.6 },
    { province: 'Bukidnon', year: 2021, yield: 4.2 },

     // Year 2020
    { province: 'Isabela', year: 2020, yield: 4.9 },
    { province: 'Nueva Ecija', year: 2020, yield: 5.6 },
    { province: 'Pangasinan', year: 2020, yield: 4.6 },
    { province: 'Tarlac', year: 2020, yield: 4.9 },
    { province: 'Iloilo', year: 2020, yield: 4.4 },
    { province: 'Bukidnon', year: 2020, yield: 4.1 },
  ];
}
