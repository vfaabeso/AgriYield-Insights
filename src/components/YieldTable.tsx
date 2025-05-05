'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import { formatNumber } from '@/lib/analysis';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp } from 'lucide-react';

interface YieldTableProps {
  data: ProvinceYieldAnalysis[];
}

export function YieldTable({ data }: YieldTableProps) {
  if (!data || data.length === 0) {
    return <p className="text-center text-muted-foreground mt-4">No yield data available.</p>;
  }

  const latestYear = data[0]?.year || 'N/A'; // Assuming all data is for the same latest year

  return (
    <Table>
      <TableCaption>Historical Rice Yield Analysis ({latestYear}). Yield in metric tons per hectare.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Province</TableHead>
          <TableHead className="text-right">Current Yield</TableHead>
          <TableHead className="text-right">Historical Avg.</TableHead>
          <TableHead className="text-right">Converted Rice</TableHead>
          <TableHead className="text-center">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((item) => (
          <TableRow key={item.province} className={item.isBelowThreshold ? 'bg-destructive/10' : ''}>
            <TableCell className="font-medium">{item.province}</TableCell>
            <TableCell className="text-right">{formatNumber(item.yield)}</TableCell>
            <TableCell className="text-right">{formatNumber(item.averageYield)}</TableCell>
            <TableCell className="text-right">{formatNumber(item.convertedRiceYield)}</TableCell>
            <TableCell className="text-center">
              {item.isBelowThreshold ? (
                <Badge variant="destructive" className="bg-accent text-accent-foreground">
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  Alert
                </Badge>
              ) : (
                 <Badge variant="secondary" className="bg-primary/10 text-primary">
                   <TrendingUp className="mr-1 h-3 w-3" />
                    Stable
                 </Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
