import { getAllGauges } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Gauge, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { GaugeStatusChart } from '@/components/gauge-status-chart';
import { GaugeTypeChart } from '@/components/gauge-type-chart';
import { UpcomingCalibrations } from '@/components/upcoming-calibrations';
import { OverdueCalibrations } from '@/components/overdue-calibrations';
import Link from 'next/link';

export default async function OverviewPage() {
  const gauges = await getAllGauges();

  const totalGauges = gauges.length;
  const okGauges = gauges.filter((g) => g.status === 'OK').length;
  const dueSoonGauges = gauges.filter((g) => g.status === 'Due Soon').length;
  const overdueGauges = gauges.filter((g) => g.status === 'Overdue').length;

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">Dashboard Overview</h1>
      </header>
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/dashboard">
            <Card className="hover:bg-accent/50 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Gauges</CardTitle>
                <Gauge className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalGauges}</div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/dashboard?status=OK">
            <Card className="hover:bg-accent/50 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Status OK</CardTitle>
                <CheckCircle className="h-4 w-4 text-chart-2" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{okGauges}</div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/dashboard?status=Due Soon">
            <Card className="hover:bg-accent/50 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Due Soon</CardTitle>
                <Clock className="h-4 w-4 text-chart-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dueSoonGauges}</div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/dashboard?status=Overdue">
            <Card className="hover:bg-accent/50 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overdueGauges}</div>
              </CardContent>
            </Card>
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <div className="xl:col-span-2">
            <GaugeStatusChart gauges={gauges} />
          </div>
          <GaugeTypeChart gauges={gauges} />
          <UpcomingCalibrations gauges={gauges} />
          <div className="xl:col-span-2">
             {/* This could be another chart or component */}
          </div>
           <OverdueCalibrations gauges={gauges} />
        </div>
      </main>
    </div>
  );
}
