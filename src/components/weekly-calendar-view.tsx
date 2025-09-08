
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  format,
  isSameDay,
  isToday,
} from 'date-fns';
import { de } from 'date-fns/locale/de';
import { enUS } from 'date-fns/locale/en-US';
import type { Gauge } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

export function WeeklyCalendarView({ gauges, currentDate }: { gauges: Gauge[], currentDate: Date }) {
  const { language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const week = useMemo(() => {
    return eachDayOfInterval({
      start: startOfWeek(currentDate, { locale }),
      end: endOfWeek(currentDate, { locale }),
    });
  }, [currentDate, locale]);

  const gaugesByDay = useMemo(() => {
    const grouped: { [key: string]: Gauge[] } = {};
    week.forEach(day => {
      const dayKey = format(day, 'yyyy-MM-dd');
      grouped[dayKey] = gauges.filter(gauge => isSameDay(new Date(gauge.nextCalibrationDate), day));
    });
    return grouped;
  }, [week, gauges]);

  const timeSlots = Array.from({ length: 13 }, (_, i) => `${(i + 7).toString().padStart(2, '0')}:00`);

  return (
    <div className="flex h-full flex-col p-4 md:p-6">
      <div className="flex-1 grid grid-cols-[auto_1fr] overflow-auto border rounded-lg">
        <div className="row-span-1 grid grid-rows-[auto_repeat(13,minmax(0,1fr))] border-r">
          <div className="h-14"></div>
           {timeSlots.map(time => (
            <div key={time} className="flex items-center justify-center p-2 text-xs text-muted-foreground border-t">
              {time}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {week.map(day => (
            <div key={day.toString()} className="flex flex-col border-r last:border-r-0">
                <div className={cn("flex flex-col justify-between text-center p-2 h-14 border-b", isToday(day) && "bg-accent/50")}>
                    <p className="font-semibold text-sm">{format(day, 'E', { locale })}</p>
                    <p className={cn("text-xl", isToday(day) && "text-primary font-bold")}>{format(day, 'd', { locale })}</p>
                </div>
              <div className="relative grid grid-rows-[repeat(13,minmax(0,1fr))] flex-1">
                 {timeSlots.map(time => (
                  <div key={time} className="border-t h-16"></div>
                ))}
                {gaugesByDay[format(day, 'yyyy-MM-dd')]?.map(gauge => (
                    <Link
                        href={`/dashboard/gauges/${gauge.id}`}
                        key={gauge.id}
                        className={cn("absolute w-[calc(100%-4px)] ml-[2px] p-2 rounded-md text-xs shadow-md transition-all hover:scale-[1.02] hover:shadow-lg z-10",
                            gauge.status === 'Overdue' ? 'bg-destructive/80 text-destructive-foreground' : 'bg-chart-4/80 text-primary-foreground'
                        )}
                         style={{
                            top: `${((new Date(gauge.nextCalibrationDate).getHours() - 7 + 0.5) / 13) * 100}%`,
                            height: 'auto',
                        }}
                    >
                       <p className="font-bold truncate">{gauge.name}</p>
                       <p className="truncate">{gauge.location}</p>
                    </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
