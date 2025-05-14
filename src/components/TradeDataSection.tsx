
'use client';

import type { RiceTradeData } from '@/services/oec';
import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TradeChart } from '@/components/TradeChart';
import { TradeDataTable } from '@/components/TradeDataTable';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TradeDataSectionProps {
  allTradeData: RiceTradeData[];
}

export function TradeDataSection({ allTradeData }: TradeDataSectionProps) {
  const [selectedYear, setSelectedYear] = useState<string>('all'); // 'all' or year as string

  const uniqueYears = useMemo(() => {
    if (!allTradeData) return [];
    const years = new Set(allTradeData.map(d => d.year.toString()));
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a)); // Descending
  }, [allTradeData]);

  const filteredData = useMemo(() => {
    if (!allTradeData) return [];
    if (selectedYear === 'all') {
      return allTradeData;
    }
    return allTradeData.filter(d => d.year.toString() === selectedYear);
  }, [allTradeData, selectedYear]);

  const importChangeLabel = useMemo(() => {
    if (!allTradeData) return null;

    const data2022 = allTradeData.find(d => d.year === 2022);
    const data2023 = allTradeData.find(d => d.year === 2023);

    if (data2022 && data2023 && data2022.importsValue !== undefined && data2023.importsValue !== undefined) {
      if (data2022.importsValue === 0) {
        return (
            <span className="text-sm text-muted-foreground flex items-center">
                <Minus className="mr-1 h-4 w-4" />
                Cannot calculate % change from 2022 (zero base). 2023 Imports: ${data2023.importsValue.toLocaleString()}.
            </span>
        );
      }
      const percentChange = ((data2023.importsValue - data2022.importsValue) / data2022.importsValue) * 100;
      const roundedPercentChange = parseFloat(percentChange.toFixed(1));

      if (roundedPercentChange > 0) {
        return (
          <span className="text-sm text-green-600 flex items-center">
            <TrendingUp className="mr-1 h-4 w-4" />
            Imports increased by {roundedPercentChange}% from 2022 to 2023.
          </span>
        );
      } else if (roundedPercentChange < 0) {
        return (
          <span className="text-sm text-red-600 flex items-center">
            <TrendingDown className="mr-1 h-4 w-4" />
            Imports decreased by {Math.abs(roundedPercentChange)}% from 2022 to 2023.
          </span>
        );
      } else {
        return (
            <span className="text-sm text-muted-foreground flex items-center">
                <Minus className="mr-1 h-4 w-4" />
                Import value showed no change from 2022 to 2023.
            </span>
        );
      }
    }
    return (
        <span className="text-sm text-muted-foreground flex items-center">
            <Minus className="mr-1 h-4 w-4" />
            Import data for 2022 or 2023 unavailable for % change comparison.
        </span>
    );
  }, [allTradeData]);

  if (!allTradeData || allTradeData.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Philippines Rice Trade Overview</CardTitle>
            <CardDescription>Imports vs. Exports (USD Value)</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground">No trade data available.</p>
          </CardContent>
        </Card>
        <TradeDataTable data={[]} /> {/* Show empty table structure */}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col space-y-2">
          <div className="flex flex-col space-y-2 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
            <div>
              <CardTitle>Philippines Rice Trade Overview</CardTitle>
              <CardDescription>
                Imports vs. Exports (USD Value)
                {selectedYear !== 'all' ? ` for ${selectedYear}` : ''}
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
          {importChangeLabel && <div className="pt-2">{importChangeLabel}</div>}
        </CardHeader>
        <CardContent>
          <TradeChart data={filteredData} />
        </CardContent>
      </Card>

      <TradeDataTable data={filteredData} />
    </div>
  );
}
