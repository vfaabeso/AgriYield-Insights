
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import type { RiceYield } from '@/services/philippines-statistics-authority';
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
import { AlertTriangle, TrendingUp, Minus } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, Tooltip as ChartTooltip } from 'recharts';

interface YieldTableProps {
  latestAnalyzedData: ProvinceYieldAnalysis[];
  allHistoricalData: RiceYield[];
}

export function YieldTable({ latestAnalyzedData, allHistoricalData }: YieldTableProps) {
  if (!latestAnalyzedData || latestAnalyzedData.length === 0) {
    return <p className="text-center text-muted-foreground mt-4">No yield data available.</p>;
  }

  const latestYear = latestAnalyzedData.find(item => item.year > 0)?.year || new Date().getFullYear();

  const getYieldForYear = (provinceName: string, year: number) => {
    const record = allHistoricalData.find(item => item.province === provinceName && item.year === year);
    return record ? formatNumber(record.yield) : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />;
  };

  const getSparklineData = (provinceName: string) => {
    return allHistoricalData
      .filter(item => item.province === provinceName)
      .sort((a, b) => a.year - b.year)
      .map(item => ({ year: item.year.toString(), yield: item.yield }));
  };

  return (
    <Table>
      <TableCaption>Provincial Rice Yield Analysis. Yield in metric tons per hectare (mt/ha).</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="min-w-[120px]">Province</TableHead>
          <TableHead className="text-right">Yield {latestYear}</TableHead>
          <TableHead className="text-right">Yield {latestYear - 1}</TableHead>
          <TableHead className="text-right">Yield {latestYear - 2}</TableHead>
          <TableHead className="text-right">Avg. Yield (20-22)</TableHead>
          <TableHead className="text-right">Overall Avg. Yield</TableHead>
          <TableHead className="text-center w-[120px]">Trend</TableHead>
          <TableHead className="text-center">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {latestAnalyzedData.sort((a,b) => a.province.localeCompare(b.province)).map((item) => {
          const sparklineData = getSparklineData(item.province);
          return (
            <TableRow key={item.province} className={item.isBelowThreshold ? 'bg-destructive/10' : ''}>
              <TableCell className="font-medium">{item.province}</TableCell>
              <TableCell className="text-right">{formatNumber(item.yield)}</TableCell>
              <TableCell className="text-right">{getYieldForYear(item.province, latestYear - 1)}</TableCell>
              <TableCell className="text-right">{getYieldForYear(item.province, latestYear - 2)}</TableCell>
              <TableCell className="text-right">{formatNumber(item.threeYearAverageYield)}</TableCell>
              <TableCell className="text-right">{formatNumber(item.averageYield)}</TableCell>
              <TableCell className="text-center p-1">
                {sparklineData.length > 1 ? (
                  <div style={{ width: '100px', height: '30px', margin: 'auto' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sparklineData}>
                        <ChartTooltip
                          contentStyle={{ fontSize: '10px', padding: '2px 5px' }}
                          labelStyle={{ display: 'none' }}
                          formatter={(value: number) => [formatNumber(value), 'Yield']}
                        />
                        <Line type="monotone" dataKey="yield" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <Minus className="h-4 w-4 text-muted-foreground mx-auto" />
                )}
              </TableCell>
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
          );
        })}
      </TableBody>
    </Table>
  );
}
