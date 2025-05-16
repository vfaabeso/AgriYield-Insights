
'use client';

import type { ProvinceConsumptionAnalysis } from '@/types/consumption';
import { formatNumber } from '@/lib/analysis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, ShieldCheck } from 'lucide-react';

interface ConsumptionTableProps {
  consumptionData: ProvinceConsumptionAnalysis[];
}

export function ConsumptionTable({ consumptionData }: ConsumptionTableProps) {
  if (!consumptionData || consumptionData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Provincial Rice Production vs. Consumption</CardTitle>
          <CardDescription>Insights into rice sufficiency at the provincial level.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">No consumption data available.</p>
        </CardContent>
      </Card>
    );
  }

  // Consider adding filtering/sorting here if needed in the future

  return (
    <Card>
      <CardHeader>
        <CardTitle>Provincial Rice Production vs. Consumption</CardTitle>
        <CardDescription>
          Comparison of rice production and consumption by province.
          Alerts indicate consumption exceeding production. (Values in metric tons)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="max-h-[600px] overflow-y-auto">
          <Table>
            <TableCaption>Rice production and consumption data. All figures in metric tons.</TableCaption>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead className="min-w-[150px]">Province</TableHead>
                <TableHead className="w-[100px] text-center">Year</TableHead>
                <TableHead className="text-right">Production (mt)</TableHead>
                <TableHead className="text-right">Consumption (mt)</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {consumptionData.map((item, index) => (
                <TableRow key={`${item.province}-${item.year}-${index}`} className={item.isShortfall ? 'bg-destructive/10' : ''}>
                  <TableCell className="font-medium">{item.province}</TableCell>
                  <TableCell className="text-center">{item.year}</TableCell>
                  <TableCell className="text-right">{formatNumber(item.production)}</TableCell>
                  <TableCell className="text-right">{formatNumber(item.consumption)}</TableCell>
                  <TableCell className="text-center">
                    {item.isShortfall ? (
                      <Badge variant="destructive" className="bg-accent text-accent-foreground hover:bg-accent/80 text-xs">
                        <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                        Shortfall ({formatNumber(item.shortfallAmount)})
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-primary/50 text-primary hover:bg-primary/10 text-xs">
                        <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                        Sufficient
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
