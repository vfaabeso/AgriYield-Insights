'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import { formatNumber } from '@/lib/analysis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface AlertNotificationsProps {
  data: ProvinceYieldAnalysis[];
}

export function AlertNotifications({ data }: AlertNotificationsProps) {
  const alerts = data.filter(item => item.isBelowThreshold);

  if (alerts.length === 0) {
    return (
       <Card>
           <CardHeader>
             <CardTitle className="flex items-center">
                 <AlertTriangle className="mr-2 h-5 w-5 text-primary" /> Yield Alerts
             </CardTitle>
             <CardDescription>Provinces with potential rice yield concerns based on 2022 data compared to their 2020-2022 average.</CardDescription>
           </CardHeader>
           <CardContent>
              <p className="text-muted-foreground">No provinces currently flagged for low 2022 yield.</p>
           </CardContent>
       </Card>
    );
  }

  return (
    <Card className="border-accent bg-accent/5">
      <CardHeader>
        <CardTitle className="flex items-center text-accent-foreground">
          <AlertTriangle className="mr-2 h-5 w-5 text-accent" /> Yield Alerts ({alerts.length})
        </CardTitle>
         <CardDescription className="text-accent-foreground/80">
            Provinces where 2022 yield is more than 10% below their 2020-2022 average.
            (Yield 2022 &lt; Avg. '20-'22 * 0.9)
         </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {alerts.map((item) => (
            <li key={item.province} className="flex flex-col p-2 rounded-md hover:bg-accent/10 gap-1">
              <span className="font-medium text-sm sm:text-base truncate" title={item.province}>{item.province}</span>
               <Badge 
                 variant="destructive" 
                 className="bg-accent text-accent-foreground text-xs px-2 py-1 w-full whitespace-pre-line text-center"
               >
                 <AlertTriangle className="mr-1.5 h-3 w-3 shrink-0" /> 
                 {`2022: ${formatNumber(item.yield2022)}\n(Avg: ${formatNumber(item.threeYearAverageYield)})`}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}