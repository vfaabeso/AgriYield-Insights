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
             <CardDescription>Provinces with potential rice yield concerns.</CardDescription>
           </CardHeader>
           <CardContent>
              <p className="text-muted-foreground">No provinces currently flagged for low yield.</p>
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
         <CardDescription className="text-accent-foreground/80">Provinces where current yield is significantly below historical average.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {alerts.map((item) => (
            <li key={item.province} className="flex justify-between items-center p-2 rounded-md hover:bg-accent/10">
              <span className="font-medium">{item.province}</span>
               <Badge variant="destructive" className="bg-accent text-accent-foreground">
                 {formatNumber(item.yield)} mt/ha (Avg: {formatNumber(item.averageYield)})
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
