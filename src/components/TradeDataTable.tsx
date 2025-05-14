
'use client';

import type { RiceTradeData } from '@/services/oec';
import { formatCurrency } from '@/lib/analysis';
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
import { Table2 } from 'lucide-react'; // Icon for data tables

interface TradeDataTableProps {
  data: RiceTradeData[];
}

export function TradeDataTable({ data }: TradeDataTableProps) {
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
           Rice Trade Data Details
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableCaption>Detailed rice import and export values per year (USD).</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Year</TableHead>
              <TableHead className="text-right">Imports (USD)</TableHead>
              <TableHead className="text-right">Exports (USD)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((item) => (
              <TableRow key={item.year}>
                <TableCell className="font-medium">{item.year}</TableCell>
                <TableCell className="text-right">{formatCurrency(item.importsValue)}</TableCell>
                <TableCell className="text-right">{formatCurrency(item.exportsValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
