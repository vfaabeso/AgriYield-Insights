
'use server';

import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';

/**
 * Reads an XLSX file and converts a specified sheet to an array of objects.
 * @param relativeFilePath Path to the XLSX file relative to the project root (e.g., 'src/sheets/MyData.xlsx').
 * @param sheetName Optional name of the sheet to read. If not provided, the first sheet is read.
 * @returns A promise that resolves to an array of objects, where each object represents a row.
 *          Returns an empty array if the file or sheet is not found, or if an error occurs.
 */
export async function readXlsxSheetAsJson(
  relativeFilePath: string,
  sheetName?: string
): Promise<Record<string, any>[]> {
  const absoluteFilePath = path.join(process.cwd(), relativeFilePath);

  try {
    if (!fs.existsSync(absoluteFilePath)) {
      console.warn(`XLSX file not found: ${absoluteFilePath}`);
      return [];
    }

    // Read the file content into a buffer first
    const fileBuffer = fs.readFileSync(absoluteFilePath);
    // Then, parse the buffer with XLSX
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });

    const sheetToRead = sheetName || workbook.SheetNames[0];

    if (!workbook.SheetNames.includes(sheetToRead)) {
      console.warn(`Sheet "${sheetToRead}" not found in ${absoluteFilePath}`);
      return [];
    }

    const worksheet = workbook.Sheets[sheetToRead];
    const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet);
    return jsonData;
  } catch (error) {
    console.error(`Error reading XLSX file ${absoluteFilePath}:`, error);
    return [];
  }
}

