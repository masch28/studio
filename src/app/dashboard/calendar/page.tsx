
'use client';

import { useState, useEffect } from 'react';
import { addMonths, subMonths, addWeeks, subWeeks } from 'date-fns';
import { getAllGauges } from '@/lib/data';
import { WeeklyCalendarView } from '@/components/weekly-calendar-view';
import { MonthlyCalendarView } from '@/components/monthly-calendar-view';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import type { Gauge } from '@/lib/types';
import { cn } from '@/lib/utils';


export default function CalendarPage() {
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week'>('month');

  useEffect(() => {
    getAllGauges().then(data => {
        setGauges(data);
        setLoading(false);
    });
  }, []);

  const handlePrev = () => {
    if (view === 'month') {
      setCurrentDate(subMonths(currentDate, 1));
    } else {
      setCurrentDate(subWeeks(currentDate, 1));
    }
  };

  const handleNext = () => {
    if (view === 'month') {
      setCurrentDate(addMonths(currentDate, 1));
    } else {
      setCurrentDate(addWeeks(currentDate, 1));
    }
  };

  const handleGoToToday = () => {
    setCurrentDate(new Date());
  };

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold hidden md:block">Calibration Calendar</h1>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={handlePrev}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={handleGoToToday}>
                    Today
                </Button>
                <Button variant="outline" size="icon" onClick={handleNext}>
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
             <h2 className="text-lg font-semibold">
                {format(currentDate, 'MMMM yyyy')}
            </h2>
        </div>
        <div className='flex items-center gap-2 rounded-md bg-muted p-1'>
            <Button 
                variant={view === 'month' ? 'default' : 'ghost'} 
                size="sm" 
                onClick={() => setView('month')}
                className={cn("h-8 px-3", view === 'month' && 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90')}
                >
                Month
            </Button>
            <Button 
                variant={view === 'week' ? 'default' : 'ghost'} 
                size="sm" 
                onClick={() => setView('week')}
                className={cn("h-8 px-3", view === 'week' && 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90')}
                >
                Week
            </Button>
        </div>
      </header>
      <main className="flex-1 overflow-auto">
        {loading ? (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        ) : view === 'week' ? (
          <WeeklyCalendarView gauges={gauges} currentDate={currentDate} />
        ) : (
          <MonthlyCalendarView gauges={gauges} currentDate={currentDate} />
        )}
      </main>
    </div>
  );
}
