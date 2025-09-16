
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { Gauge } from '@/lib/types';
import { GAUGE_TYPES } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { format, getYear } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function CalibrationHeatmap({ gauges }: { gauges: Gauge[] }) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const currentYear = getYear(new Date());
  const [selectedYear, setSelectedYear] = React.useState<number>(currentYear);

  const data = React.useMemo(() => {
    const heatmap: { [key: string]: { [key: number]: number } } = {};
    GAUGE_TYPES.forEach(type => {
      heatmap[type] = {};
      for (let i = 0; i < 12; i++) {
        heatmap[type][i] = 0;
      }
    });

    gauges.forEach(gauge => {
      const nextCalDate = new Date(gauge.nextCalibrationDate);
      if (getYear(nextCalDate) === selectedYear) {
        const month = nextCalDate.getMonth();
        if (heatmap[gauge.type]) {
          heatmap[gauge.type][month]++;
        }
      }
    });

    return GAUGE_TYPES.map(type => {
      const counts = Object.values(heatmap[type]);
      const total = counts.reduce((sum, count) => sum + count, 0);
      return {
        type,
        counts,
        total,
      };
    }).filter(row => row.total > 0);
  }, [gauges, selectedYear]);

  const maxCount = React.useMemo(() => Math.max(1, ...data.flatMap(row => row.counts)), [data]);

  const getCellColor = (count: number) => {
    if (count === 0) return 'bg-muted/30';
    const opacity = Math.min(1, 0.2 + (count / maxCount) * 0.8);
    return `bg-primary`;
  };
  
  const monthLabels = Array.from({ length: 12 }, (_, i) => format(new Date(0, i), 'LLL', { locale }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
            <div>
                <CardTitle>{i18n.calibrationHeatmap}</CardTitle>
                <CardDescription>{i18n.monthlyCalibrationLoad}</CardDescription>
            </div>
            <Tabs defaultValue={String(currentYear)} onValueChange={(value) => setSelectedYear(Number(value))} className="w-auto">
              <TabsList>
                <TabsTrigger value={String(currentYear)}>This Year</TabsTrigger>
                <TabsTrigger value={String(currentYear + 1)}>Next Year</TabsTrigger>
              </TabsList>
            </Tabs>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <TooltipProvider>
          <div className="grid" style={{ gridTemplateColumns: `auto repeat(12, 1fr) auto`}}>
            {/* Empty corner */}
            <div />
            {/* Month Headers */}
            {monthLabels.map(label => (
              <div key={label} className="text-center text-xs font-semibold text-muted-foreground p-2 capitalize">
                {label}
              </div>
            ))}
             {/* Total Header */}
            <div className="text-center text-xs font-semibold text-muted-foreground p-2">Total</div>

            {/* Heatmap Rows */}
            {data.map(({ type, counts, total }) => (
              <React.Fragment key={type}>
                {/* Type Label */}
                <div className="text-sm font-medium text-muted-foreground pr-4 py-2 text-right whitespace-nowrap">
                   {i18n[(type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type}
                </div>
                {/* Cells */}
                {counts.map((count, monthIndex) => (
                  <Tooltip key={`${type}-${monthIndex}`}>
                    <TooltipTrigger asChild>
                      <div className="flex items-center justify-center p-1">
                        <div
                          className={cn('w-full h-8 rounded-sm flex items-center justify-center', getCellColor(count))}
                          style={{ opacity: count > 0 ? Math.min(1, 0.2 + (count / maxCount) * 0.8) : 1 }}
                        >
                           {count > 0 && <span className="text-xs font-bold mix-blend-screen text-white">{count}</span>}
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{count} {count === 1 ? 'calibration' : 'calibrations'}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
                {/* Total Cell */}
                <div className="flex items-center justify-center p-2 text-sm font-bold border-l ml-2">
                  {total}
                </div>
              </React.Fragment>
            ))}
          </div>
        </TooltipProvider>
        {data.length === 0 && (
            <p className="text-center text-muted-foreground py-8">No calibration data to display for {selectedYear}.</p>
        )}
      </CardContent>
    </Card>
  );
}
