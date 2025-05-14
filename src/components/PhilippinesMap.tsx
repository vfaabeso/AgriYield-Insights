
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import { formatNumber } from '@/lib/analysis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { MapPin, AlertTriangle } from 'lucide-react'; // Added AlertTriangle
import * as React from 'react';

interface PhilippinesMapProps {
  data: ProvinceYieldAnalysis[];
}

// Helper function to convert province names to SVG-friendly IDs
const provinceToId = (name: string): string => name.toLowerCase().replace(/\s+/g, '-').replace(/[().]/g, '');


// IMPORTANT: This is a highly simplified placeholder for SVG path data.
// You should replace this with actual SVG path data for Philippine provinces.
const philippinesProvincePaths = [
  { id: 'isabela', name: 'Isabela', d: 'M60,10 L70,10 L65,20 Z', viewBox: '0 0 100 50' },
  { id: 'nueva-ecija', name: 'Nueva Ecija', d: 'M60,25 L70,25 L65,35 Z', viewBox: '0 0 100 50' },
  { id: 'pangasinan', name: 'Pangasinan', d: 'M45,15 L55,15 L50,25 Z', viewBox: '0 0 100 50' },
  { id: 'tarlac', name: 'Tarlac', d: 'M45,30 L55,30 L50,40 Z', viewBox: '0 0 100 50' },
  { id: 'iloilo', name: 'Iloilo', d: 'M30,60 L40,60 L35,70 Z', viewBox: '0 0 100 120' },
  { id: 'bukidnon', name: 'Bukidnon', d: 'M70,75 L80,75 L75,85 Z', viewBox: '0 0 100 120' },
  // Add more provinces here with their actual SVG path data
];


export function PhilippinesMap({ data }: PhilippinesMapProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="mr-2 h-5 w-5 text-primary" /> Provincial Yield Map
          </CardTitle>
          <CardDescription>Visual overview of rice yield status by province based on 2022 data compared to 2020-22 average.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">No yield data to display on the map.</p>
        </CardContent>
      </Card>
    );
  }

  const dataMap = new Map<string, ProvinceYieldAnalysis>();
  data.forEach(item => {
    dataMap.set(provinceToId(item.province), item);
  });

  const hasAlerts = data.some(p => p.isBelowThreshold);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <MapPin className={`mr-2 h-5 w-5 ${hasAlerts ? 'text-accent' : 'text-primary'}`} /> Provincial Yield Map
        </CardTitle>
        <CardDescription>
          Yield status (2022 vs '20-'22 avg). Red/Yellow indicates yield &lt;90% of avg. Hover for details.
          <br />
          <span className="text-xs text-muted-foreground">Note: Simplified map. Replace with detailed SVG.</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center items-center">
        <TooltipProvider>
          <svg viewBox="0 0 100 100" width="100%" height="auto" className="max-h-[400px] stroke-1 stroke-background">
            <rect width="100" height="100" fill="hsl(var(--muted))" />
            
            {philippinesProvincePaths.map((pathDef) => {
              const provinceData = dataMap.get(pathDef.id);
              let fill = "hsl(var(--secondary-foreground))"; 
              let tooltipContent = <p>{pathDef.name}</p>;

              if (provinceData) {
                fill = provinceData.isBelowThreshold ? 'hsl(var(--accent))' : 'hsl(var(--primary))';
                tooltipContent = (
                  <div className="space-y-1">
                    <p className="font-semibold flex items-center">
                      {provinceData.isBelowThreshold && <AlertTriangle className="mr-1.5 h-4 w-4 text-accent-foreground" />}
                      {pathDef.name}
                    </p>
                    <p>Latest Yield ({provinceData.year}): {formatNumber(provinceData.yield)} mt/ha</p>
                    {provinceData.yield2022 !== undefined && (
                      <p>2022 Yield: {formatNumber(provinceData.yield2022)} mt/ha</p>
                    )}
                    <p>Avg. '20-'22: {formatNumber(provinceData.threeYearAverageYield)} mt/ha</p>
                    <div className={`flex items-center ${provinceData.isBelowThreshold ? 'text-accent-foreground font-semibold' : ''}`}>
                      Status: 
                      {provinceData.isBelowThreshold ? 
                        <span className="ml-1">Alert (2022 &lt; 90% of '20-'22 Avg)</span> : 
                        <span className="ml-1">Stable (2022)</span>
                      }
                    </div>
                  </div>
                );
              }

              return (
                <Tooltip key={pathDef.id}>
                  <TooltipTrigger asChild>
                    <path
                      id={pathDef.id}
                      d={pathDef.d}
                      fill={fill}
                      className="cursor-pointer hover:opacity-80 transition-opacity"
                      strokeWidth="0.5"
                      stroke="hsl(var(--background))"
                    />
                  </TooltipTrigger>
                  <TooltipContent className={provinceData?.isBelowThreshold ? 'bg-accent/90 border-accent-foreground/50 text-accent-foreground' : ''}>
                    {tooltipContent}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </svg>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}

