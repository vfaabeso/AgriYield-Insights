
import { getHistoricalRiceYield } from '@/services/philippines-statistics-authority';
// import { getRiceTradeData } from '@/services/oec'; // Removed
import { analyzeYieldData } from '@/lib/analysis';
import { YieldTable } from '@/components/YieldTable';
// import { TradeDataSection } from '@/components/TradeDataSection'; // Removed
import { AlertNotifications } from '@/components/AlertNotifications';
import { PhilippinesMap } from '@/components/PhilippinesMap';
import { FilterableHistoricalYieldTable } from '@/components/FilterableHistoricalYieldTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Package, BarChart3, MapPin, ListTree } from 'lucide-react';

export default async function Home() {
  // const [rawYieldData, tradeData] = await Promise.all([ // Modified
  //   getHistoricalRiceYield(),
  //   getRiceTradeData(),
  // ]);
  const rawYieldData = await getHistoricalRiceYield(); // Modified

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
                {/* Pass rawYieldData as allHistoricalData to YieldTable for the AI Chatbot */}
                <YieldTable latestAnalyzedData={analyzedYieldData} allHistoricalData={rawYieldData} />
              </CardContent>
            </Card>

            {/* Trade Data Section (Chart with Dropdown + Table) */}
            {/* <TradeDataSection allTradeData={tradeData} /> Removed */}

            {/* New Filterable Historical Yield Table */}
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
