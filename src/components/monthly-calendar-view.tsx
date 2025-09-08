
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

export function MonthlyCalendarView({ gauges, currentDate }: { gauges: Gauge[], currentDate: Date }) {
  const { language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const daysInMonth = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { locale });
    const end = endOfWeek(endOfMonth(currentDate), { locale });
    return eachDayOfInterval({ start, end });
  }, [currentDate, locale]);

  const gaugesByDay = useMemo(() => {
    const grouped: { [key: string]: Gauge[] } = {};
    daysInMonth.forEach(day => {
      const dayKey = format(day, 'yyyy-MM-dd');
      grouped[dayKey] = gauges.filter(gauge => isSameDay(new Date(gauge.nextCalibrationDate), day));
    });
    return grouped;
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
          const gaugesForDay = gaugesByDay[dayKey] || [];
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
                    {gaugesForDay.map(gauge => (
                        <Link
                            href={`/dashboard/gauges/${gauge.id}`}
                            key={gauge.id}
                            className={cn("block p-1.5 rounded-md text-xs",
                                gauge.status === 'Overdue' ? 'bg-destructive/80 text-destructive-foreground hover:bg-destructive/90' : 'bg-chart-4/80 text-primary-foreground hover:bg-chart-4/90'
                            )}
                        >
                            <p className="font-semibold truncate">{gauge.name}</p>
                        </Link>
                    ))}
                </div>
              </ScrollArea>
            </div>
          );
        })}
      </div>
    </div>
  );
}
