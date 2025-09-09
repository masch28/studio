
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
import { AlertTriangle, Truck } from 'lucide-react';

export function WeeklyCalendarView({ gauges, currentDate }: { gauges: Gauge[], currentDate: Date }) {
  const { language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const week = useMemo(() => {
    return eachDayOfInterval({
      start: startOfWeek(currentDate, { locale }),
      end: endOfWeek(currentDate, { locale }),
    });
  }, [currentDate, locale]);

  const { calibrationsByDay, returnsByDay } = useMemo(() => {
    const calibrations: { [key: string]: Gauge[] } = {};
    const returns: { [key: string]: Gauge[] } = {};
    
    week.forEach(day => {
      const dayKey = format(day, 'yyyy-MM-dd');
      calibrations[dayKey] = gauges.filter(gauge => isSameDay(new Date(gauge.nextCalibrationDate), day));
      returns[dayKey] = gauges.filter(gauge => gauge.expectedReturnDate && isSameDay(new Date(gauge.expectedReturnDate), day));
    });

    return { calibrationsByDay: calibrations, returnsByDay: returns };
  }, [week, gauges]);

  const timeSlots = Array.from({ length: 13 }, (_, i) => `${(i + 7).toString().padStart(2, '0')}:00`);
  const now = new Date();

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
          {week.map((day, dayIndex) => (
            <div key={day.toString()} className="flex flex-col border-r last:border-r-0">
                <div className={cn("flex flex-col justify-between text-center p-2 h-14 border-b", isToday(day) && "bg-accent/50")}>
                    <p className="font-semibold text-sm">{format(day, 'E', { locale })}</p>
                    <p className={cn("text-xl", isToday(day) && "text-primary font-bold")}>{format(day, 'd', { locale })}</p>
                </div>
              <div className="relative grid grid-rows-[repeat(13,minmax(0,1fr))] flex-1">
                 {timeSlots.map(time => (
                  <div key={time} className="border-t h-16"></div>
                ))}
                
                {/* Render Calibration Events */}
                {calibrationsByDay[format(day, 'yyyy-MM-dd')]?.map(gauge => (
                    <Link
                        href={`/dashboard/gauges/${gauge.id}`}
                        key={`cal-${gauge.id}`}
                        className={cn("absolute w-[calc(100%-4px)] ml-[2px] p-2 rounded-md text-xs shadow-md transition-all hover:scale-[1.02] hover:shadow-lg z-10",
                            gauge.status === 'Overdue' ? 'bg-destructive/80 text-destructive-foreground' : 'bg-primary/70 text-primary-foreground'
                        )}
                         style={{
                            top: `${((new Date(gauge.nextCalibrationDate).getHours() - 7 + 0.5) / 13) * 100}%`,
                            height: 'auto',
                        }}
                    >
                       <p className="font-bold truncate">Cal: {gauge.name}</p>
                       <p className="truncate">{gauge.location}</p>
                    </Link>
                ))}

                {/* Render Return Events */}
                {returnsByDay[format(day, 'yyyy-MM-dd')]?.map(gauge => {
                    const isReturnOverdue = new Date(gauge.expectedReturnDate!) < now && !isSameDay(new Date(gauge.expectedReturnDate!), now);
                    return (
                        <Link
                            href={`/dashboard/gauges/${gauge.id}`}
                            key={`ret-${gauge.id}`}
                            className={cn("absolute w-[calc(100%-4px)] ml-[2px] p-2 rounded-md text-xs shadow-md transition-all hover:scale-[1.02] hover:shadow-lg z-10",
                                isReturnOverdue 
                                ? 'bg-amber-500/80 text-white hover:bg-amber-500/90' 
                                : 'bg-chart-2/80 text-white hover:bg-chart-2/90'
                            )}
                            style={{
                                top: `${((new Date(gauge.expectedReturnDate!).getHours() - 6.5) / 13) * 100}%`, // Position slightly different to avoid overlap
                                height: 'auto',
                            }}
                        >
                            <div className="flex items-center gap-1.5">
                                {isReturnOverdue ? <AlertTriangle className="h-3 w-3 shrink-0" /> : <Truck className="h-3 w-3 shrink-0" />}
                                <div className="truncate">
                                    <p className="font-bold truncate">Return: {gauge.name}</p>
                                    <p className="truncate">{gauge.serviceProvider?.name}</p>
                                </div>
                            </div>
                        </Link>
                    )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
