
'use client';

import type { RiceYield } from '@/services/philippines-statistics-authority';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from '@/components/ui/table';
import { formatNumber } from '@/lib/analysis';
import { ListTree } from 'lucide-react';

interface FilterableHistoricalYieldTableProps {
  allHistoricalData: RiceYield[];
}

export function FilterableHistoricalYieldTable({ allHistoricalData }: FilterableHistoricalYieldTableProps) {
  const [selectedYear, setSelectedYear] = useState<string>('all');

  const uniqueYears = useMemo(() => {
    if (!allHistoricalData) return [];
    const years = new Set(allHistoricalData.map(d => d.year.toString()));
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a)); // Descending
  }, [allHistoricalData]);

  const filteredData = useMemo(() => {
    if (!allHistoricalData) return [];
    const dataToSort = selectedYear === 'all'
      ? allHistoricalData
      : allHistoricalData.filter(d => d.year.toString() === selectedYear);
    
    // Sort by Province, then by Year (especially useful for "All Years")
    return [...dataToSort].sort((a, b) => {
      if (a.province < b.province) return -1;
      if (a.province > b.province) return 1;
      if (a.year < b.year) return -1;
      if (a.year > b.year) return 1;
      return 0;
    });
  }, [allHistoricalData, selectedYear]);

  if (!allHistoricalData || allHistoricalData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <ListTree className="mr-2 h-5 w-5 text-primary" />
            Historical Rice Yield Records
          </CardTitle>
          <CardDescription>Detailed rice yield data by province and year.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">No historical yield data available.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col space-y-2 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
          <div>
            <CardTitle className="flex items-center">
              <ListTree className="mr-2 h-5 w-5 text-primary" />
              Historical Rice Yield Records
            </CardTitle>
            <CardDescription>
              Detailed rice yield data. Filter by year.
              {selectedYear !== 'all' ? ` Showing data for ${selectedYear}.` : ' Showing all years.'}
            </CardDescription>
          </div>
          <div className="w-full sm:w-[180px] pt-2 sm:pt-0">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger>
                <SelectValue placeholder="Select Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                {uniqueYears.map(year => (
                  <SelectItem key={year} value={year}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredData.length === 0 && selectedYear !== 'all' ? (
          <p className="text-center text-muted-foreground py-4">No data available for the selected year ({selectedYear}).</p>
        ) : (
          <div className="max-h-[500px] overflow-y-auto">
            <Table>
              <TableCaption>
                {selectedYear === 'all' ? 'All historical rice yield records.' : `Rice yield records for ${selectedYear}.`}
                Yield in metric tons per hectare (mt/ha).
              </TableCaption>
              <TableHeader className="sticky top-0 bg-card z-10">
                <TableRow>
                  <TableHead className="min-w-[150px]">Province</TableHead>
                  <TableHead className="w-[100px]">Year</TableHead>
                  <TableHead className="text-right">Yield (mt/ha)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((item, index) => (
                  <TableRow key={`${item.province}-${item.year}-${index}`}>
                    <TableCell className="font-medium">{item.province}</TableCell>
                    <TableCell>{item.year}</TableCell>
                    <TableCell className="text-right">{formatNumber(item.yield)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {filteredData.length === 0 && selectedYear === 'all' && (
            <p className="text-center text-muted-foreground py-4">No historical yield data found.</p>
        )}
      </CardContent>
    </Card>
  );
}
