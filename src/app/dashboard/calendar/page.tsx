
import { getAllGauges } from '@/lib/data';
import { WeeklyCalendarView } from '@/components/weekly-calendar-view';

export default async function CalendarPage() {
  const gauges = await getAllGauges();

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">Calibration Calendar</h1>
      </header>
      <div className="flex-1 overflow-auto">
        <WeeklyCalendarView gauges={gauges} />
      </div>
    </div>
  );
}
