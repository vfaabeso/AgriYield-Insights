
'use client';

import type { RiceTradeData } from '@/services/oec';
import { PHP_USD_CONVERSION_RATE } from '@/lib/analysis';
import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { TradeChart } from '@/components/TradeChart';
import { TradeDataTable } from '@/components/TradeDataTable';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TradeDataSectionProps {
  allTradeData: RiceTradeData[];
}

export function TradeDataSection({ allTradeData }: TradeDataSectionProps) {
  const [selectedYear, setSelectedYear] = useState<string>('all'); // 'all' or year as string
  const [selectedCurrency, setSelectedCurrency] = useState<'USD' | 'PHP'>('USD');

  const uniqueYears = useMemo(() => {
    if (!allTradeData) return [];
    const years = new Set(allTradeData.map(d => d.year.toString()));
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a)); // Descending
  }, [allTradeData]);

  const filteredDataByYear = useMemo(() => {
    if (!allTradeData) return [];
    if (selectedYear === 'all') {
      return allTradeData;
    }
    return allTradeData.filter(d => d.year.toString() === selectedYear);
  }, [allTradeData, selectedYear]);

  const displayData = useMemo(() => {
    if (selectedCurrency === 'PHP') {
      return filteredDataByYear.map(item => ({
        ...item,
        importsValue: item.importsValue * PHP_USD_CONVERSION_RATE,
        exportsValue: item.exportsValue * PHP_USD_CONVERSION_RATE,
      }));
    }
    return filteredDataByYear;
  }, [filteredDataByYear, selectedCurrency]);


  const importChangeLabel = useMemo(() => {
    if (!allTradeData) return null;

    const data2022 = allTradeData.find(d => d.year === 2022);
    const data2023 = allTradeData.find(d => d.year === 2023);

    if (data2022 && data2023 && data2022.importsValue !== undefined && data2023.importsValue !== undefined) {
      if (data2022.importsValue === 0) {
        return (
            <span className="text-sm text-muted-foreground flex items-center">
                <Minus className="mr-1 h-4 w-4" />
                Cannot calculate % change from 2022 (zero base). 2023 Imports (USD): ${data2023.importsValue.toLocaleString()}.
            </span>
        );
      }
      const percentChange = ((data2023.importsValue - data2022.importsValue) / data2022.importsValue) * 100;
      const roundedPercentChange = parseFloat(percentChange.toFixed(1));

      if (roundedPercentChange > 0) {
        return (
          <span className="text-sm text-green-600 flex items-center">
            <TrendingUp className="mr-1 h-4 w-4" />
            Imports (USD) increased by {roundedPercentChange}% from 2022 to 2023.
          </span>
        );
      } else if (roundedPercentChange < 0) {
        return (
          <span className="text-sm text-red-600 flex items-center">
            <TrendingDown className="mr-1 h-4 w-4" />
            Imports (USD) decreased by {Math.abs(roundedPercentChange)}% from 2022 to 2023.
          </span>
        );
      } else {
        return (
            <span className="text-sm text-muted-foreground flex items-center">
                <Minus className="mr-1 h-4 w-4" />
                Import value (USD) showed no change from 2022 to 2023.
            </span>
        );
      }
    }
    return (
        <span className="text-sm text-muted-foreground flex items-center">
            <Minus className="mr-1 h-4 w-4" />
            Import data for 2022 or 2023 (USD) unavailable for % change comparison.
        </span>
    );
  }, [allTradeData]);

  if (!allTradeData || allTradeData.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Philippines Rice Trade Overview</CardTitle>
            <CardDescription>Imports vs. Exports ({selectedCurrency})</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground">No trade data available.</p>
          </CardContent>
        </Card>
        <TradeDataTable data={[]} selectedCurrency={selectedCurrency} /> {/* Show empty table structure */}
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
                Imports vs. Exports ({selectedCurrency})
                {selectedYear !== 'all' ? ` for ${selectedYear}` : ''}
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0">
               <RadioGroup
                defaultValue="USD"
                onValueChange={(value: 'USD' | 'PHP') => setSelectedCurrency(value)}
                className="flex items-center space-x-2"
              >
                <div className="flex items-center space-x-1">
                  <RadioGroupItem value="USD" id="usd-radio" />
                  <Label htmlFor="usd-radio">USD</Label>
                </div>
                <div className="flex items-center space-x-1">
                  <RadioGroupItem value="PHP" id="php-radio" />
                  <Label htmlFor="php-radio">PHP</Label>
                </div>
              </RadioGroup>
              <div className="w-full sm:w-[180px]">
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
          </div>
          {importChangeLabel && <div className="pt-2">{importChangeLabel}</div>}
        </CardHeader>
        <CardContent>
          <TradeChart data={displayData} selectedCurrency={selectedCurrency} />
        </CardContent>
      </Card>

      <TradeDataTable data={displayData} selectedCurrency={selectedCurrency} />
    </div>
  );
}
