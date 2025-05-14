
import { getHistoricalRiceYield } from '@/services/philippines-statistics-authority';
import { getRiceTradeData } from '@/services/oec';
import { analyzeYieldData } from '@/lib/analysis';
import { YieldTable } from '@/components/YieldTable';
import { TradeChart } from '@/components/TradeChart';
import { TradeDataTable } from '@/components/TradeDataTable'; // Import the new table component
import { AlertNotifications } from '@/components/AlertNotifications';
import { PhilippinesMap } from '@/components/PhilippinesMap'; // Import the new map component
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Package, BarChart3, MapPin, ListTree } from 'lucide-react'; // Using relevant icons. ListTree for detailed data.

export default async function Home() {
  // Fetch data in parallel
  const [rawYieldData, tradeData] = await Promise.all([
    getHistoricalRiceYield(),
    getRiceTradeData(),
  ]);

  // Analyze yield data (provides latest year summary with historical averages)
  const analyzedYieldData = analyzeYieldData(rawYieldData);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 md:px-6">
        <h1 className="text-2xl font-semibold text-primary flex items-center">
           <Package className="mr-2 h-6 w-6" /> {/* Icon for AgriYield */}
           AgriYield Insights
        </h1>
         {/* Future placeholder for navigation or user actions */}
      </header>

      <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
        <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
          {/* Sidebar Column (Alerts & Map) */}
          <div className="md:col-span-1 lg:col-span-1 space-y-6">
             <AlertNotifications data={analyzedYieldData} />
             <PhilippinesMap data={analyzedYieldData} />
          </div>

          {/* Main Data Visualization Column (Table & Trade Chart) */}
          <div className="md:col-span-2 lg:col-span-3 space-y-6">
            {/* Yield Table Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                   <BarChart3 className="mr-2 h-5 w-5 text-primary"/> Provincial Rice Yield Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <YieldTable latestAnalyzedData={analyzedYieldData} allHistoricalData={rawYieldData} />
              </CardContent>
            </Card>

             {/* Trade Chart Card */}
            <TradeChart data={tradeData} />

            {/* Trade Data Table Card */}
            <TradeDataTable data={tradeData} />
          </div>
        </div>
      </main>

      <footer className="border-t bg-card py-4 px-4 md:px-6 text-center text-sm text-muted-foreground">
        Data sourced from PSA & OEC | AgriYield Insights &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
