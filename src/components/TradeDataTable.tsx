
'use client';

import type { RiceTradeData } from '@/services/oec';
import { formatDisplayValue, PHP_USD_CONVERSION_RATE } from '@/lib/analysis';
import { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Import Select components
import { Table2 } from 'lucide-react';

interface TradeDataTableProps {
  data: RiceTradeData[]; // Expects data in USD, filtered by year from parent
}

export function TradeDataTable({ data }: TradeDataTableProps) {
  const [selectedCurrency, setSelectedCurrency] = useState<'USD' | 'PHP'>('USD');

  const displayData = useMemo(() => {
    if (selectedCurrency === 'PHP') {
      return data.map(item => ({
        ...item,
        importsValue: item.importsValue * PHP_USD_CONVERSION_RATE,
        exportsValue: item.exportsValue * PHP_USD_CONVERSION_RATE,
      }));
    }
    return data;
  }, [data, selectedCurrency]);

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Table2 className="mr-2 h-5 w-5 text-primary"/>
            Rice Trade Data Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">No trade data available for the table.</p>
        </CardContent>
      </Card>
    );
  }

  // Sort data by year in ascending order, consistent with the chart
  const sortedData = [...displayData].sort((a, b) => a.year - b.year);

  return (
    <Card>
      <CardHeader className="flex flex-col space-y-2 sm:flex-row sm:justify-between sm:items-center">
        <CardTitle className="flex items-center">
           <Table2 className="mr-2 h-5 w-5 text-primary"/>
           Rice Trade Data Details ({selectedCurrency})
        </CardTitle>
        <div className="w-full sm:w-[120px]">
            <Select
                value={selectedCurrency}
                onValueChange={(value: 'USD' | 'PHP') => setSelectedCurrency(value)}
            >
                <SelectTrigger>
                    <SelectValue placeholder="Select Currency" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="PHP">PHP</SelectItem>
                </SelectContent>
            </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableCaption>Detailed rice import and export values per year ({selectedCurrency}).</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Year</TableHead>
              <TableHead className="text-right">Imports ({selectedCurrency})</TableHead>
              <TableHead className="text-right">Exports ({selectedCurrency})</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((item) => (
              <TableRow key={item.year}>
                <TableCell className="font-medium">{item.year}</TableCell>
                <TableCell className="text-right">{formatDisplayValue(item.importsValue, selectedCurrency, PHP_USD_CONVERSION_RATE)}</TableCell>
                <TableCell className="text-right">{formatDisplayValue(item.exportsValue, selectedCurrency, PHP_USD_CONVERSION_RATE)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

