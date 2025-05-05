'use client';

import type { RiceTradeData } from '@/services/oec';
import { formatCurrency } from '@/lib/analysis';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartTooltipContent, ChartContainer, ChartTooltip } from '@/components/ui/chart'; // Use shadcn chart components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface TradeChartProps {
  data: RiceTradeData[];
}

export function TradeChart({ data }: TradeChartProps) {
  if (!data || data.length === 0) {
    return <p className="text-center text-muted-foreground mt-4">No trade data available.</p>;
  }

  const chartData = data.sort((a, b) => a.year - b.year); // Ensure data is sorted by year

   const chartConfig = {
     imports: {
       label: "Imports",
       color: "hsl(var(--chart-1))", // Use theme color variable
     },
     exports: {
       label: "Exports",
       color: "hsl(var(--chart-2))", // Use theme color variable
     },
   } satisfies import("@/components/ui/chart").ChartConfig

  return (
     <Card>
        <CardHeader>
          <CardTitle>Philippines Rice Trade Overview</CardTitle>
          <CardDescription>Imports vs. Exports (USD Value)</CardDescription>
        </CardHeader>
        <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="year"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => value.toString()} // Keep year as number
                      />
                      <YAxis
                         tickFormatter={(value) => formatCurrency(value)}
                         tickLine={false}
                         axisLine={false}
                         tickMargin={8}
                         width={80} // Adjust width for formatted labels
                      />
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent labelFormatter={(label) => `Year ${label}`} formatter={(value) => formatCurrency(value as number)} />}
                      />
                      <Legend />
                      <Bar dataKey="importsValue" name="Imports" fill="var(--color-imports)" radius={4} />
                      <Bar dataKey="exportsValue" name="Exports" fill="var(--color-exports)" radius={4} />
                    </BarChart>
                 </ResponsiveContainer>
            </ChartContainer>
        </CardContent>
     </Card>
  );
}
