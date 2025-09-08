
import { getAllGauges } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Clock, AlertTriangle } from 'lucide-react';
import { GaugeStatusChart } from '@/components/gauge-status-chart';
import { GaugeTypeChart } from '@/components/gauge-type-chart';
import { UpcomingCalibrations } from '@/components/upcoming-calibrations';
import { OverdueCalibrations } from '@/components/overdue-calibrations';
import { de } from '@/lib/i18n';

export default async function OverviewPage() {
  const gauges = await getAllGauges();

  const dueSoonGauges = gauges.filter((g) => g.status === 'Due Soon');
  const overdueGauges = gauges.filter((g) => g.status === 'Overdue');

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{de.dashboardOverview}</h1>
      </header>
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="grid gap-6 md:grid-cols-2">
            <UpcomingCalibrations gauges={dueSoonGauges} />
            <OverdueCalibrations gauges={overdueGauges} />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <GaugeStatusChart gauges={gauges} />
          </div>
          <div className="lg:col-span-2">
            <GaugeTypeChart gauges={gauges} />
          </div>
        </div>
      </main>
    </div>
  );
}
