
import { getHistoricalRiceYield } from '@/services/philippines-statistics-authority';
import { getConsumptionData } from '@/services/consumption-data';
import { analyzeYieldData } from '@/lib/analysis';
import { YieldTable } from '@/components/YieldTable';
import { AlertNotifications } from '@/components/AlertNotifications';
import { PhilippinesMap } from '@/components/PhilippinesMap';
import { ConsumptionTable } from '@/components/ConsumptionTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, BarChart3, MapPin, AreaChart } from 'lucide-react';
import { AIInsightsBox } from '@/components/AIInsightsBox'; // Import AIInsightsBox
import { FilterableHistoricalYieldTable } from '@/components/FilterableHistoricalYieldTable';


export default async function Home() {
  const [rawYieldData, consumptionData] = await Promise.all([
    getHistoricalRiceYield(),
    getConsumptionData(),
  ]);

  const analyzedYieldData = analyzeYieldData(rawYieldData);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 md:px-6">
        <h1 className="text-2xl font-semibold text-primary flex items-center">
           <Package className="mr-2 h-6 w-6" />
           AgriYield Insights
        </h1>
      </header>

      <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          <div className="md:col-span-1 lg:col-span-1 space-y-6">
             <AlertNotifications data={analyzedYieldData} />
             {/* AIInsightsBox moved here */}
             <AIInsightsBox 
                analyzedYieldData={analyzedYieldData} 
                allHistoricalYieldData={rawYieldData} 
                consumptionData={consumptionData} 
              />
             <PhilippinesMap data={analyzedYieldData} />
          </div>

          <div className="md:col-span-2 lg:col-span-3 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                   <BarChart3 className="mr-2 h-5 w-5 text-primary"/> Provincial Rice Yield Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Pass rawYieldData (as allHistoricalData) to YieldTable */}
                <YieldTable latestAnalyzedData={analyzedYieldData} allHistoricalData={rawYieldData} />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                   <AreaChart className="mr-2 h-5 w-5 text-primary"/> Regional Rice Production vs. Consumption
                </CardTitle>
              </CardHeader>
              <CardContent>
                 <ConsumptionTable consumptionData={consumptionData} />
              </CardContent>
            </Card>
            
            <FilterableHistoricalYieldTable allHistoricalData={rawYieldData} />
          </div>
        </div>
      </main>

      <footer className="border-t bg-card py-4 px-4 md:px-6 text-center text-sm text-muted-foreground">
        Data sourced from PSA | AgriYield Insights &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
