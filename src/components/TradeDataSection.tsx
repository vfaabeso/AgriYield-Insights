
'use client';

import type { RiceTradeData } from '@/services/oec';
import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TradeChart } from '@/components/TradeChart';
import { TradeDataTable } from '@/components/TradeDataTable';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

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
        <CardHeader className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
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
        </CardHeader>
        <CardContent>
          <TradeChart data={filteredData} />
        </CardContent>
      </Card>

      <TradeDataTable data={filteredData} />
    </div>
  );
}
