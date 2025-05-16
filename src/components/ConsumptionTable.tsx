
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
import { AlertTriangle, ShieldCheck, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, Tooltip as ChartTooltipRecharts } from 'recharts';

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

  // Determine overall latest year for dynamic column headers, if desired, or use fixed headers
  // For simplicity with potentially varied latest years per province, fixed headers are used here.

  return (
    <Card>
      <CardHeader>
        <CardTitle>Provincial Rice Production vs. Consumption</CardTitle>
        <CardDescription>
          Comparison of rice production and consumption by province.
          Alerts indicate consumption exceeding production in the latest available year for the province.
          All values in metric tons.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="max-h-[700px] overflow-y-auto">
          <Table>
            <TableCaption>
              Rice production and consumption data. Surplus/Deficit trend over available years.
            </TableCaption>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead className="min-w-[150px] whitespace-nowrap">Province</TableHead>
                <TableHead className="text-right whitespace-nowrap">Prod. (Latest)</TableHead>
                <TableHead className="text-right whitespace-nowrap">Cons. (Latest)</TableHead>
                <TableHead className="text-right whitespace-nowrap">Prod. (Year-1)</TableHead>
                <TableHead className="text-right whitespace-nowrap">Cons. (Year-1)</TableHead>
                <TableHead className="text-right whitespace-nowrap">Prod. (Year-2)</TableHead>
                <TableHead className="text-right whitespace-nowrap">Cons. (Year-2)</TableHead>
                <TableHead className="text-center w-[120px] whitespace-nowrap">Trend (Surplus/Deficit)</TableHead>
                <TableHead className="text-center whitespace-nowrap">Status (Latest Year)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {consumptionData.map((item) => (
                <TableRow key={item.province} className={item.latestYearData?.isShortfall ? 'bg-destructive/10' : ''}>
                  <TableCell className="font-medium">{item.province}</TableCell>
                  
                  <TableCell className="text-right">
                    {item.latestYearData ? `${formatNumber(item.latestYearData.production)} (${item.latestYearData.year})` : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.latestYearData ? `${formatNumber(item.latestYearData.consumption)} (${item.latestYearData.year})` : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />}
                  </TableCell>

                  <TableCell className="text-right">
                    {item.yearMinus1Data ? `${formatNumber(item.yearMinus1Data.production)} (${item.yearMinus1Data.year})` : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.yearMinus1Data ? `${formatNumber(item.yearMinus1Data.consumption)} (${item.yearMinus1Data.year})` : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />}
                  </TableCell>

                  <TableCell className="text-right">
                    {item.yearMinus2Data ? `${formatNumber(item.yearMinus2Data.production)} (${item.yearMinus2Data.year})` : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.yearMinus2Data ? `${formatNumber(item.yearMinus2Data.consumption)} (${item.yearMinus2Data.year})` : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />}
                  </TableCell>
                  
                  <TableCell className="text-center p-1">
                    {item.historicalRecords.length > 1 ? (
                      <div style={{ width: '100px', height: '30px', margin: 'auto' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={item.historicalRecords}>
                            <ChartTooltipRecharts
                              contentStyle={{ fontSize: '10px', padding: '2px 5px', background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--popover-foreground))', borderRadius: 'var(--radius-sm)' }}
                              labelStyle={{ display: 'none' }}
                              formatter={(value: number | string, name: string) => {
                                const val = typeof value === 'number' ? value : parseFloat(value);
                                const status = val >= 0 ? "Surplus" : "Deficit";
                                return [`${status}: ${formatNumber(Math.abs(val))}`, ''];
                              }}
                              itemStyle={{}}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="surplusDeficit" 
                              stroke={item.historicalRecords.some(r => r.surplusDeficit < 0) ? "hsl(var(--accent))" : "hsl(var(--primary))"} 
                              strokeWidth={2} 
                              dot={false} 
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <Minus className="h-4 w-4 text-muted-foreground mx-auto" />
                    )}
                  </TableCell>

                  <TableCell className="text-center">
                    {item.latestYearData ? (
                      item.latestYearData.isShortfall ? (
                        <Badge variant="destructive" className="bg-accent text-accent-foreground hover:bg-accent/80 text-xs">
                          <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                          Shortfall ({formatNumber(item.latestYearData.shortfallAmount)})
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-primary/50 text-primary hover:bg-primary/10 text-xs">
                          <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                          Sufficient
                        </Badge>
                      )
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        <Minus className="mr-1.5 h-3.5 w-3.5" />
                        No Data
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
