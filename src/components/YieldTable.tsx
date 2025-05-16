
'use client';

import type { ProvinceYieldAnalysis } from '@/lib/analysis';
import type { RiceYield } from '@/services/philippines-statistics-authority';
import { formatNumber } from '@/lib/analysis';
import { useState, useMemo, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Minus, ChevronsUpDown, CheckIcon, Search, ListFilter, SortAsc, SortDesc, CalendarDays, ArrowUpDown, Eye, EyeOff } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, Tooltip as ChartTooltipRecharts } from 'recharts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'; 

interface YieldTableProps {
  latestAnalyzedData: ProvinceYieldAnalysis[];
  allHistoricalData: RiceYield[];
}

type SortKey = 'province' | 'yield' | 'threeYearAverageYield' | 'averageYield' | 'status';
type SortDirection = 'asc' | 'desc';

const INITIAL_ROW_COUNT = 15;

export function YieldTable({ latestAnalyzedData, allHistoricalData }: YieldTableProps) {
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>('all');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'province', direction: 'asc' });
  const [provinceSearch, setProvinceSearch] = useState('');
  const [isProvincePopoverOpen, setIsProvincePopoverOpen] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);

  const overallLatestYear = useMemo(() => {
    if (!latestAnalyzedData || latestAnalyzedData.length === 0) return new Date().getFullYear();
    return latestAnalyzedData.reduce((maxYear, item) => Math.max(maxYear, item.year), 0) || new Date().getFullYear();
  }, [latestAnalyzedData]);

  const uniqueProvinces = useMemo(() => {
    if (!latestAnalyzedData) return [];
    const provinces = new Set(latestAnalyzedData.map(d => d.province));
    return Array.from(provinces).sort((a, b) => a.localeCompare(b));
  }, [latestAnalyzedData]);

  const uniqueYearsForFilter = useMemo(() => {
    if (!latestAnalyzedData) return [];
    const years = new Set(latestAnalyzedData.map(d => d.year.toString()));
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a));
  }, [latestAnalyzedData]);


  const processedData = useMemo(() => {
    if (!latestAnalyzedData) return [];

    let filtered = [...latestAnalyzedData];

    if (selectedProvinces.length > 0) {
      filtered = filtered.filter(item => selectedProvinces.includes(item.province));
    }

    if (selectedYearFilter !== 'all') {
      filtered = filtered.filter(item => item.year.toString() === selectedYearFilter);
    }

    filtered.sort((a, b) => {
      let valA, valB;

      if (sortConfig.key === 'status') {
        valA = a.isBelowThreshold;
        valB = b.isBelowThreshold;
        if (sortConfig.direction === 'asc') { // Alerts first
          return (valA === valB) ? 0 : valA ? -1 : 1;
        } else { // Stable first
          return (valA === valB) ? 0 : valA ? 1 : -1;
        }
      } else if (sortConfig.key === 'province') {
        valA = a.province.toLowerCase();
        valB = b.province.toLowerCase();
      } else {
        valA = Number(a[sortConfig.key as keyof ProvinceYieldAnalysis]) || 0;
        valB = Number(b[sortConfig.key as keyof ProvinceYieldAnalysis]) || 0;
      }
      

      if (valA < valB) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (valA > valB) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      // Secondary sort by province name if primary values are equal
      if (sortConfig.key !== 'province') {
        return a.province.localeCompare(b.province);
      }
      return 0;
    });

    return filtered;
  }, [latestAnalyzedData, selectedProvinces, selectedYearFilter, sortConfig]);
  
  const displayedData = useMemo(() => {
    return showAllRows ? processedData : processedData.slice(0, INITIAL_ROW_COUNT);
  }, [processedData, showAllRows]);

  const getYieldForYear = (provinceName: string, year: number) => {
    const record = allHistoricalData.find(item => item.province === provinceName && item.year === year);
    return record ? formatNumber(record.yield) : <Minus className="h-4 w-4 text-muted-foreground mx-auto" />;
  };

  const getSparklineData = (provinceName: string) => {
    return allHistoricalData
      .filter(item => item.province === provinceName)
      .sort((a, b) => a.year - b.year)
      .map(item => ({ year: item.year.toString(), yield: item.yield }));
  };

  const handleSort = (key: SortKey) => {
    let direction: SortDirection = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const toggleProvinceSelection = (province: string) => {
    setSelectedProvinces(prev =>
      prev.includes(province) ? prev.filter(p => p !== province) : [...prev, province]
    );
  };
  
  const filteredUniqueProvinces = useMemo(() => {
    if (!provinceSearch) return uniqueProvinces;
    return uniqueProvinces.filter(p => p.toLowerCase().includes(provinceSearch.toLowerCase()));
  }, [uniqueProvinces, provinceSearch]);


  if (!latestAnalyzedData || latestAnalyzedData.length === 0) {
    return <p className="text-center text-muted-foreground mt-4 py-4">No analyzed yield data available to display.</p>;
  }

  return (
    <>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div className="flex-1">
                 <CardDescription>
                    Filter by province, latest data year, and sort the table. Yields in mt/ha.
                 </CardDescription>
            </div>
             <div className="flex flex-wrap justify-end gap-2 w-full sm:w-auto">
                <Popover open={isProvincePopoverOpen} onOpenChange={setIsProvincePopoverOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={isProvincePopoverOpen}
                            className="w-full sm:w-[180px] justify-between"
                        >
                            <ListFilter className="mr-2 h-4 w-4 shrink-0" />
                            <span className="truncate">
                                {selectedProvinces.length > 0
                                    ? selectedProvinces.length === 1
                                        ? selectedProvinces[0]
                                        : `${selectedProvinces.length} Selected`
                                    : "Provinces..."}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[250px] p-0">
                        <Command>
                            <CommandInput 
                                placeholder="Search province..." 
                                value={provinceSearch}
                                onValueChange={setProvinceSearch}
                            />
                            <CommandList>
                                <CommandEmpty>No province found.</CommandEmpty>
                                <CommandGroup>
                                    {filteredUniqueProvinces.map((province) => (
                                    <CommandItem
                                        key={province}
                                        value={province}
                                        onSelect={() => {
                                            toggleProvinceSelection(province);
                                        }}
                                    >
                                        <CheckIcon
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            selectedProvinces.includes(province) ? "opacity-100" : "opacity-0"
                                        )}
                                        />
                                        {province}
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                            {selectedProvinces.length > 0 && (
                                <Button variant="ghost" size="sm" className="w-full justify-center mt-1" onClick={() => setSelectedProvinces([])}>
                                    Clear selection
                                </Button>
                            )}
                        </Command>
                    </PopoverContent>
                </Popover>

                <Select value={selectedYearFilter} onValueChange={setSelectedYearFilter}>
                    <SelectTrigger className="w-full sm:w-[150px]">
                        <CalendarDays className="mr-2 h-4 w-4 shrink-0" />
                        <SelectValue placeholder="Year (Latest)" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Latest</SelectItem>
                        {uniqueYearsForFilter.map(year => (
                            <SelectItem key={year} value={year}>
                                {year}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                 <Select
                    value={`${sortConfig.key}-${sortConfig.direction}`}
                    onValueChange={(value) => {
                        const [key, direction] = value.split('-') as [SortKey, SortDirection];
                        setSortConfig({ key, direction });
                    }}
                >
                    <SelectTrigger className="w-full sm:w-[170px]">
                         <ArrowUpDown className="mr-2 h-4 w-4 shrink-0" />
                        <SelectValue placeholder="Sort..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="province-asc">Province (A-Z)</SelectItem>
                        <SelectItem value="province-desc">Province (Z-A)</SelectItem>
                        <SelectItem value="yield-desc">Latest Yield (High)</SelectItem>
                        <SelectItem value="yield-asc">Latest Yield (Low)</SelectItem>
                        <SelectItem value="threeYearAverageYield-desc">Avg. '20-'22 (High)</SelectItem>
                        <SelectItem value="threeYearAverageYield-asc">Avg. '20-'22 (Low)</SelectItem>
                        <SelectItem value="averageYield-desc">Overall Avg. (High)</SelectItem>
                        <SelectItem value="averageYield-asc">Overall Avg. (Low)</SelectItem>
                        <SelectItem value="status-asc">Status (Alerts First)</SelectItem>
                        <SelectItem value="status-desc">Status (Stable First)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
      </CardHeader>

      {displayedData.length === 0 ? (
         <p className="text-center text-muted-foreground py-10">
           {latestAnalyzedData.length > 0 ? "No data matches your current filters." : "No yield data available to display."}
         </p>
      ) : (
      <Table>
        <TableCaption>
            Provincial Rice Yield Analysis. Yields in metric tons per hectare (mt/ha).
            {selectedProvinces.length > 0 && ` Showing data for ${selectedProvinces.length} province(s).`}
            {selectedYearFilter !== 'all' && ` Showing data where latest entry is from ${selectedYearFilter}.`}
            {!showAllRows && processedData.length > INITIAL_ROW_COUNT && ` Displaying ${INITIAL_ROW_COUNT} of ${processedData.length} rows.`}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[120px] cursor-pointer hover:bg-muted/50" onClick={() => handleSort('province')}>
              Province {sortConfig.key === 'province' && (sortConfig.direction === 'asc' ? <SortAsc className="inline ml-1 h-4 w-4" /> : <SortDesc className="inline ml-1 h-4 w-4" />)}
            </TableHead>
            <TableHead className="text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSort('yield')}>
              Yield {overallLatestYear} {sortConfig.key === 'yield' && (sortConfig.direction === 'asc' ? <SortAsc className="inline ml-1 h-4 w-4" /> : <SortDesc className="inline ml-1 h-4 w-4" />)}
            </TableHead>
            <TableHead className="text-right">Yield {overallLatestYear - 1}</TableHead>
            <TableHead className="text-right">Yield {overallLatestYear - 2}</TableHead>
            <TableHead className="text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSort('threeYearAverageYield')}>
              Avg. '20-'22 {sortConfig.key === 'threeYearAverageYield' && (sortConfig.direction === 'asc' ? <SortAsc className="inline ml-1 h-4 w-4" /> : <SortDesc className="inline ml-1 h-4 w-4" />)}
            </TableHead>
            <TableHead className="text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSort('averageYield')}>
              Overall Avg. {sortConfig.key === 'averageYield' && (sortConfig.direction === 'asc' ? <SortAsc className="inline ml-1 h-4 w-4" /> : <SortDesc className="inline ml-1 h-4 w-4" />)}
            </TableHead>
            <TableHead className="text-center w-[120px]">Trend (All Years)</TableHead>
            <TableHead className="text-center cursor-pointer hover:bg-muted/50" onClick={() => handleSort('status')}>
              Status {sortConfig.key === 'status' && (sortConfig.direction === 'asc' ? <SortAsc className="inline ml-1 h-4 w-4" /> : <SortDesc className="inline ml-1 h-4 w-4" />)}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayedData.map((item) => {
            const sparklineData = getSparklineData(item.province);
            return (
              <TableRow key={`${item.province}-${item.year}`} className={item.isBelowThreshold ? 'bg-destructive/10 hover:bg-destructive/20' : 'hover:bg-muted/50'}>
                <TableCell className="font-medium">{item.province}</TableCell>
                <TableCell className="text-right">{formatNumber(item.yield)}</TableCell>
                <TableCell className="text-right">{getYieldForYear(item.province, overallLatestYear - 1)}</TableCell>
                <TableCell className="text-right">{getYieldForYear(item.province, overallLatestYear - 2)}</TableCell>
                <TableCell className="text-right">{formatNumber(item.threeYearAverageYield)}</TableCell>
                <TableCell className="text-right">{formatNumber(item.averageYield)}</TableCell>
                <TableCell className="text-center p-1">
                  {sparklineData.length > 1 ? (
                    <div style={{ width: '100px', height: '30px', margin: 'auto' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={sparklineData}>
                          <ChartTooltipRecharts
                            contentStyle={{ fontSize: '10px', padding: '2px 5px', background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--popover-foreground))', borderRadius: 'var(--radius-sm)' }}
                            labelStyle={{ display: 'none' }}
                            formatter={(value: number | string) => [formatNumber(typeof value === 'number' ? value : parseFloat(value)), 'Yield']}
                            itemStyle={{}}
                          />
                          <Line type="monotone" dataKey="yield" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <Minus className="h-4 w-4 text-muted-foreground mx-auto" />
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {item.isBelowThreshold ? (
                    <Badge variant="destructive" className="bg-accent text-accent-foreground hover:bg-accent/80">
                      <AlertTriangle className="mr-1 h-3 w-3" />
                      Alert
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-primary/50 text-primary hover:bg-primary/10">
                      <TrendingUp className="mr-1 h-3 w-3" />
                      Stable
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      )}
      {processedData.length > INITIAL_ROW_COUNT && (
        <CardFooter className="pt-4 justify-center">
            <Button
                variant="outline"
                onClick={() => setShowAllRows(prev => !prev)}
            >
                {showAllRows ? <EyeOff className="mr-2" /> : <Eye className="mr-2" />}
                {showAllRows ? "Show Fewer Rows" : `Show All ${processedData.length} Rows`}
            </Button>
        </CardFooter>
      )}
    </>
  );
}
