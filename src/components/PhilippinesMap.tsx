
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import { formatNumber } from '@/lib/analysis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { MapPin } from 'lucide-react';
import * as React from 'react';

interface PhilippinesMapProps {
  data: ProvinceYieldAnalysis[];
}

// Helper function to convert province names to SVG-friendly IDs
const provinceToId = (name: string): string => name.toLowerCase().replace(/\s+/g, '-').replace(/[().]/g, '');


// IMPORTANT: This is a highly simplified placeholder for SVG path data.
// You should replace this with actual SVG path data for Philippine provinces.
// Each province should have an 'id' that matches the format from provinceToId(),
// a 'name' for display, and 'd' for the SVG path definition.
// Coordinates and shapes are purely illustrative.
const philippinesProvincePaths = [
  { id: 'isabela', name: 'Isabela', d: 'M60,10 L70,10 L65,20 Z', viewBox: '0 0 100 50' },
  { id: 'nueva-ecija', name: 'Nueva Ecija', d: 'M60,25 L70,25 L65,35 Z', viewBox: '0 0 100 50' },
  { id: 'pangasinan', name: 'Pangasinan', d: 'M45,15 L55,15 L50,25 Z', viewBox: '0 0 100 50' },
  { id: 'tarlac', name: 'Tarlac', d: 'M45,30 L55,30 L50,40 Z', viewBox: '0 0 100 50' },
  { id: 'iloilo', name: 'Iloilo', d: 'M30,60 L40,60 L35,70 Z', viewBox: '0 0 100 120' }, // Adjusted viewBox for rough positioning
  { id: 'bukidnon', name: 'Bukidnon', d: 'M70,75 L80,75 L75,85 Z', viewBox: '0 0 100 120' }, // Adjusted viewBox
  // Add more provinces here with their actual SVG path data
  // For a full map, you'll need paths for all relevant provinces.
];


export function PhilippinesMap({ data }: PhilippinesMapProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="mr-2 h-5 w-5 text-primary" /> Provincial Yield Map
          </CardTitle>
          <CardDescription>Visual overview of rice yield status by province based on 2022 data.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">No yield data to display on the map.</p>
        </CardContent>
      </Card>
    );
  }

  // Create a map for quick lookup of province data by its SVG ID
  const dataMap = new Map<string, ProvinceYieldAnalysis>();
  data.forEach(item => {
    dataMap.set(provinceToId(item.province), item);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <MapPin className="mr-2 h-5 w-5 text-primary" /> Provincial Yield Map
        </CardTitle>
        <CardDescription>
          Yield status by province (2022 vs 2020-22 avg). Hover for details.
          <br />
          <span className="text-xs text-muted-foreground">Note: This is a simplified map. Replace with detailed SVG.</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center items-center">
        <TooltipProvider>
          <svg viewBox="0 0 100 100" width="100%" height="auto" className="max-h-[400px] stroke-1 stroke-background">
            {/* Placeholder for a general map background, e.g., archipelago outline */}
            <rect width="100" height="100" fill="hsl(var(--muted))" />
            
            {philippinesProvincePaths.map((pathDef) => {
              const provinceData = dataMap.get(pathDef.id);
              let fill = "hsl(var(--secondary-foreground))"; // Default color for provinces not in data or no specific status
              let tooltipContent = <p>{pathDef.name}</p>;

              if (provinceData) {
                fill = provinceData.isBelowThreshold ? 'hsl(var(--accent))' : 'hsl(var(--primary))';
                tooltipContent = (
                  <>
                    <p className="font-semibold">{pathDef.name}</p>
                    <p>Latest Yield ({provinceData.year}): {formatNumber(provinceData.yield)} mt/ha</p>
                    {provinceData.yield2022 !== undefined && (
                      <p>2022 Yield: {formatNumber(provinceData.yield2022)} mt/ha</p>
                    )}
                    <p>Avg. '20-'22: {formatNumber(provinceData.threeYearAverageYield)} mt/ha</p>
                    <p>Status: {provinceData.isBelowThreshold ? 
                      "Alert (2022 < 90% of '20-'22 Avg)" : 
                      "Stable (2022)"}
                    </p>
                  </>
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
                      stroke="hsl(var(--background))" // Adding a slight border between shapes
                    />
                  </TooltipTrigger>
                  <TooltipContent>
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
