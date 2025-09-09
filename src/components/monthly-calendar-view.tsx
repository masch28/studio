
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  getDay
} from 'date-fns';
import { de } from 'date-fns/locale/de';
import { enUS } from 'date-fns/locale/en-US';
import type { Gauge } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';
import { useI18n } from '@/hooks/use-i18n';
import { Truck, AlertTriangle } from 'lucide-react';

export function MonthlyCalendarView({ gauges, currentDate }: { gauges: Gauge[], currentDate: Date }) {
  const { language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const daysInMonth = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { locale });
    const end = endOfWeek(endOfMonth(currentDate), { locale });
    return eachDayOfInterval({ start, end });
  }, [currentDate, locale]);

  const { calibrationsByDay, returnsByDay } = useMemo(() => {
    const calibrations: { [key: string]: Gauge[] } = {};
    const returns: { [key: string]: Gauge[] } = {};
    
    daysInMonth.forEach(day => {
      const dayKey = format(day, 'yyyy-MM-dd');
      calibrations[dayKey] = gauges.filter(gauge => isSameDay(new Date(gauge.nextCalibrationDate), day));
      returns[dayKey] = gauges.filter(gauge => gauge.expectedReturnDate && isSameDay(new Date(gauge.expectedReturnDate), day));
    });

    return { calibrationsByDay: calibrations, returnsByDay: returns };
  }, [daysInMonth, gauges]);

  const weekHeaders = useMemo(() => {
    const firstDayOfWeek = startOfWeek(new Date(), { locale });
    return Array.from({ length: 7 }).map((_, i) => format(eachDayOfInterval({start: firstDayOfWeek, end: endOfWeek(firstDayOfWeek, { locale }) })[i], 'E', { locale }));
  }, [locale]);


  return (
    <div className="flex h-full flex-col p-4 md:p-6">
      <div className="grid grid-cols-7 border-t border-l rounded-t-lg">
        {weekHeaders.map(day => (
          <div key={day} className="text-center font-semibold p-2 text-sm text-muted-foreground border-b border-r">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 grid-rows-5 flex-1 border-l border-b rounded-b-lg">
        {daysInMonth.map(day => {
          const dayKey = format(day, 'yyyy-MM-dd');
          const calibrationsForDay = calibrationsByDay[dayKey] || [];
          const returnsForDay = returnsByDay[dayKey] || [];
          const now = new Date();

          return (
            <div
              key={day.toString()}
              className={cn(
                'relative flex flex-col p-2 border-r border-b',
                !isSameMonth(day, currentDate) && 'bg-muted/50 text-muted-foreground'
              )}
            >
              <div
                className={cn(
                  'absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full text-sm',
                  isToday(day) && 'bg-primary text-primary-foreground'
                )}
              >
                {format(day, 'd')}
              </div>
              <ScrollArea className="flex-1 mt-8">
                <div className="space-y-1">
                    {calibrationsForDay.map(gauge => (
                        <Link
                            href={`/dashboard/gauges/${gauge.id}`}
                            key={`cal-${gauge.id}`}
                            className={cn("block p-1.5 rounded-md text-xs",
                                gauge.status === 'Overdue' ? 'bg-destructive/80 text-destructive-foreground hover:bg-destructive/90' : 'bg-primary/70 text-primary-foreground hover:bg-primary/80'
                            )}
                        >
                            <p className="font-semibold truncate">{gauge.name}</p>
                            <p className="truncate opacity-80">{gauge.itemNumber}</p>
                        </Link>
                    ))}
                     {returnsForDay.map(gauge => {
                        const isReturnOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < now && !isSameDay(new Date(gauge.expectedReturnDate), now);
                        return (
                            <Link
                                href={`/dashboard/gauges/${gauge.id}`}
                                key={`ret-${gauge.id}`}
                                className={cn("block p-1.5 rounded-md text-xs",
                                    isReturnOverdue 
                                    ? 'bg-amber-500/80 text-white hover:bg-amber-500/90 rounded-md' 
                                    : 'bg-chart-2/80 text-white hover:bg-chart-2/90 rounded-md'
                                )}
                            >
                                <div className="flex items-center gap-1.5">
                                    {isReturnOverdue ? <AlertTriangle className="h-3 w-3 shrink-0" /> : <Truck className="h-3 w-3 shrink-0" />}
                                    <div className="truncate">
                                        <p className="font-semibold truncate">{gauge.name}</p>
                                        <p className="truncate opacity-80">Return Expected</p>
                                    </div>
                                </div>
                            </Link>
                        )
                     })}
                </div>
              </ScrollArea>
            </div>
          );
        })}
      </div>
    </div>
  );
}
