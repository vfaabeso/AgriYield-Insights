
'use client';

import type { RiceTradeData } from '@/services/oec';
import { formatCurrency } from '@/lib/analysis';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';

interface TradeChartProps {
  data: RiceTradeData[];
}

export function TradeChart({ data }: TradeChartProps) {
  if (!data || data.length === 0) {
    // The parent TradeDataSection component will handle the main "No data available" message
    // This provides a fallback if used standalone or if filtered data becomes empty
    return <p className="text-center text-muted-foreground py-10">No trade data to display in chart for the selected period.</p>;
  }

  const chartData = data.sort((a, b) => a.year - b.year); // Ensure data is sorted by year

   const chartConfig = {
     importsValue: {
       label: "Imports",
       color: "hsl(var(--chart-1))",
     },
     exportsValue: {
       label: "Exports",
       color: "hsl(var(--chart-2))",
     },
   } satisfies import("@/components/ui/chart").ChartConfig;

  return (
     // Card, CardHeader, CardTitle, CardDescription are now handled by the parent TradeDataSection
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
         <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="year"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                // If only one year of data, XAxis might look odd.
                // For single year data, you might not need X-axis ticks or use a different chart type.
                // However, BarChart handles single data point fine for values.
                tickFormatter={(value) => data.length > 1 ? value.toString() : ""}
                // If only one item, hide tick labels to avoid clutter, or set interval={0}
                interval={data.length === 1 ? 'preserveStartEnd' : ' batalla'} // ' batalla' is recharts default. preserveStartEnd can help for single items.
                // For single data point, we might not need padding
                padding={{ left: data.length > 1 ? 10 : 30, right: data.length > 1 ? 10 : 30 }}
              />
              <YAxis
                 tickFormatter={(value) => formatCurrency(value)}
                 tickLine={false}
                 axisLine={false}
                 tickMargin={8}
                 width={80}
              />
              <ChartTooltip
                cursor={false}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="grid min-w-[8rem] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                        <div className="font-medium text-foreground">Year: {label}</div>
                        <div className="grid gap-1.5">
                          {payload.map((entry, index) => (
                            <div
                              key={`item-${index}`}
                              className="flex w-full flex-wrap items-stretch gap-2"
                            >
                              <div
                                className="shrink-0 rounded-[2px] border-[--color-border] bg-[--color-bg] h-2.5 w-2.5"
                                style={
                                  {
                                    "--color-bg": entry.color || chartConfig[entry.dataKey as keyof typeof chartConfig]?.color,
                                    "--color-border": entry.color || chartConfig[entry.dataKey as keyof typeof chartConfig]?.color,
                                  } as React.CSSProperties
                                }
                              />
                              <div className="flex flex-1 justify-between leading-none">
                                <span className="text-muted-foreground">{chartConfig[entry.dataKey as keyof typeof chartConfig]?.label || entry.name}</span>
                                <span className="font-mono font-medium tabular-nums text-foreground">
                                  {formatCurrency(entry.value as number)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend
                formatter={(value, entry) => {
                    const dataKey = entry.dataKey as keyof typeof chartConfig;
                    return chartConfig[dataKey]?.label || value;
                }}
              />
              <Bar dataKey="importsValue" name="Imports" fill="var(--color-importsValue)" radius={4} />
              <Bar dataKey="exportsValue" name="Exports" fill="var(--color-exportsValue)" radius={4} />
            </BarChart>
         </ResponsiveContainer>
    </ChartContainer>
  );
}
