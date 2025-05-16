
'use client'; 

import * as React from 'react'; // Import React for useEffect
import { useState } from 'react'; // Import useState
import { getHistoricalRiceYield } from '@/services/philippines-statistics-authority';
import { getConsumptionData } from '@/services/consumption-data';
import { analyzeYieldData, type ProvinceYieldAnalysis } from '@/lib/analysis';
import type { RiceYield } from '@/services/philippines-statistics-authority';
import type { RegionConsumptionAnalysis } from '@/types/consumption';
import { YieldTable } from '@/components/YieldTable';
import { AlertNotifications } from '@/components/AlertNotifications';
import { PhilippinesMap } from '@/components/PhilippinesMap';
import { ConsumptionTable } from '@/components/ConsumptionTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, BarChart3, MapPin, AreaChart, Bot } from 'lucide-react';
import { AIInsightsBox } from '@/components/AIInsightsBox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'; // Import DialogHeader and DialogTitle
import { Button } from '@/components/ui/button';

export default function Home() {
  const [rawYieldData, setRawYieldData] = useState<RiceYield[]>([]);
  const [consumptionData, setConsumptionData] = useState<RegionConsumptionAnalysis[]>([]);
  const [analyzedYieldData, setAnalyzedYieldData] = useState<ProvinceYieldAnalysis[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        const [yieldData, consData] = await Promise.all([
          getHistoricalRiceYield(),
          getConsumptionData(),
        ]);
        
        setRawYieldData(yieldData);
        setConsumptionData(consData);
        
        // Ensure analyzeYieldData is called only after yieldData is fetched
        if (yieldData && yieldData.length > 0) {
          setAnalyzedYieldData(analyzeYieldData(yieldData));
        } else {
          setAnalyzedYieldData([]); // Set to empty if no yield data
        }

      } catch (error) {
        console.error("Error fetching data for Home page:", error);
        // Optionally set error states here to display to the user
        setRawYieldData([]);
        setConsumptionData([]);
        setAnalyzedYieldData([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);


  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center">
          <Package className="h-12 w-12 text-primary animate-bounce" />
          <p className="text-xl font-semibold text-primary mt-4">Loading AgriYield Insights...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card px-4 md:px-6">
        <h1 className="text-2xl font-semibold text-primary flex items-center">
           <Package className="mr-2 h-6 w-6" />
           AgriYield Insights
        </h1>
      </header>

      <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 lg:col-span-4 space-y-6">
             <AlertNotifications data={analyzedYieldData} />
             <PhilippinesMap data={analyzedYieldData} />
          </div>

          <div className="md:col-span-7 lg:col-span-8 space-y-6">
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
          </div>
        </div>
      </main>

      <Button
        variant="outline"
        size="icon"
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg bg-primary text-primary-foreground hover:bg-primary/90 z-50"
        onClick={() => setIsChatOpen(true)}
        aria-label="Open AI Chat"
      >
        <Bot className="h-7 w-7" />
      </Button>

      <Dialog open={isChatOpen} onOpenChange={setIsChatOpen}>
        <DialogContent className="sm:max-w-[600px] p-0 max-h-[80vh] flex flex-col">
            {/* Visually hidden title for accessibility */}
            <DialogHeader className="sr-only">
              <DialogTitle>AI Insights Chat</DialogTitle>
            </DialogHeader>
            <AIInsightsBox 
                analyzedYieldData={analyzedYieldData} 
                allHistoricalYieldData={rawYieldData} 
                consumptionData={consumptionData} 
            />
        </DialogContent>
      </Dialog>


      <footer className="border-t bg-card py-4 px-4 md:px-6 text-center text-sm text-muted-foreground">
        Data sourced from PSA | AgriYield Insights &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
