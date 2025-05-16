
'use client';

import type { RiceTradeData } from '@/services/oec';
import { formatDisplayValue, PHP_USD_CONVERSION_RATE } from '@/lib/analysis';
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
import { Table2 } from 'lucide-react'; 

interface TradeDataTableProps {
  data: RiceTradeData[]; // This data might already be converted to PHP by the parent
  selectedCurrency: 'USD' | 'PHP';
}

export function TradeDataTable({ data, selectedCurrency }: TradeDataTableProps) {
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
  const sortedData = [...data].sort((a, b) => a.year - b.year);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
           <Table2 className="mr-2 h-5 w-5 text-primary"/>
           Rice Trade Data Details ({selectedCurrency})
        </CardTitle>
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
