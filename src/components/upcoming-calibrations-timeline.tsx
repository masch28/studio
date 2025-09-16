
"use client";

import Link from 'next/link';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

interface GroupedGauges {
  [key: string]: Gauge[];
}

export function UpcomingCalibrationsTimeline({ gauges }: { gauges: Gauge[] }) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  
  const upcomingGauges = gauges
    .filter((g) => g.status === 'Due Soon')
    .sort((a, b) => new Date(a.nextCalibrationDate).getTime() - new Date(b.nextCalibrationDate).getTime());

  const groupedGauges = upcomingGauges.reduce((acc, gauge) => {
    const dateKey = format(new Date(gauge.nextCalibrationDate), 'yyyy-MM-dd');
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(gauge);
    return acc;
  }, {} as GroupedGauges);

  const todayKey = format(new Date(), 'yyyy-MM-dd');

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
            <Clock className="h-6 w-6 text-chart-4" />
            <div>
                <CardTitle>{upcomingGauges.length} {i18n.upcoming}</CardTitle>
                <CardDescription>{i18n.gaugesDueIn30Days}</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        {upcomingGauges.length > 0 ? (
          <ScrollArea className="h-64">
            <div className="relative pr-4">
              {/* Timeline Line */}
              <div className="absolute left-4 top-2 h-full w-0.5 bg-border" />

              {Object.entries(groupedGauges).map(([date, gaugesOnDate]) => {
                const isTodayDate = date === todayKey;
                const daysLeft = differenceInDays(new Date(date), new Date());
                return (
                  <div key={date} className="relative pl-10 pb-6">
                    {/* Timeline Dot */}
                    <div className={cn(
                      "absolute left-4 top-1.5 -translate-x-1/2 w-3 h-3 rounded-full",
                      isTodayDate ? "bg-primary ring-4 ring-primary/30" : "bg-muted-foreground"
                    )} />

                    {/* Date and Days Left */}
                    <p className="text-sm font-semibold">
                      {format(new Date(date), 'PPP', { locale })}
                    </p>
                    <p className={cn(
                        "text-xs", 
                        isTodayDate ? "text-primary font-bold" : "text-muted-foreground"
                    )}>
                      {isTodayDate ? i18n.today : `${daysLeft} ${daysLeft !== 1 ? i18n.daysLeft : i18n.dayLeft}`}
                    </p>

                    {/* Gauges List */}
                    <div className="mt-2 space-y-2">
                      {gaugesOnDate.map((gauge) => (
                        <Link href={`/dashboard/gauges/${gauge.id}`} key={gauge.id} className="block p-2 -m-2 rounded-lg hover:bg-accent/50 transition-colors">
                          <p className="text-sm font-medium">{gauge.name}</p>
                          <p className="text-xs text-muted-foreground">{gauge.itemNumber} - {gauge.location}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground">{i18n.noGaugesDueSoon}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
