

'use client';
import { useState, useEffect } from 'react';
import { getAllGauges } from '@/lib/actions';
import { GaugeStatusChart } from '@/components/gauge-status-chart';
import { GaugeTypeChart } from '@/components/gauge-type-chart';
import { OverdueCalibrations } from '@/components/overdue-calibrations';
import { useI18n } from '@/hooks/use-i18n';
import type { Gauge } from '@/lib/types';
import { FileCheck2, Loader2 } from 'lucide-react';
import { ServiceStatusCard } from '@/components/service-status-card';
import { BlockedGaugesCard } from '@/components/blocked-gauges-card';
import { KpiCard } from '@/components/kpi-card';
import { UpcomingCalibrations } from '@/components/upcoming-calibrations';
import { CalibrationHeatmap } from '@/components/calibration-heatmap';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { SidebarTrigger } from '@/components/ui/sidebar';


export default function OverviewPage() {
  const { i18n } = useI18n();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const gaugesData = await getAllGauges();
      setGauges(gaugesData);
      setLoading(false);
    }
    fetchData();
  }, []);


  if (loading) {
      return (
          <div className="flex h-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
      )
  }

  const okGauges = gauges.filter((g) => g.status === 'OK');
  const dueSoonGauges = gauges.filter((g) => g.status === 'Due Soon');
  const overdueGauges = gauges.filter((g) => g.status === 'Overdue');
  const inServiceGauges = gauges.filter((g) => g.status === 'In Service');
  const blockedGauges = gauges.filter((g) => g.status === 'Blocked');

  const availableGauges = gauges.filter(g => g.status === 'OK' || g.status === 'Due Soon');
  const activeGauges = gauges.filter(g => g.status !== 'Blocked' && g.status !== 'In Service');
  
  const availabilityRate = gauges.length > 0 ? (availableGauges.length / gauges.length) * 100 : 0;
  const calibrationRate = activeGauges.length > 0 ? (okGauges.length / activeGauges.length) * 100 : 0;
  
  const unavailabilityBreakdown = [
      { name: i18n.overdue, value: overdueGauges.length, fill: 'hsl(var(--destructive))' },
      { name: i18n.inservice, value: inServiceGauges.length, fill: 'hsl(210, 80%, 60%)' },
      { name: i18n.blocked, value: blockedGauges.length, fill: 'hsl(var(--muted-foreground))' },
  ];
  

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <h1 className="text-xl font-semibold">{i18n.dashboardOverview}</h1>
        </div>
         <Button asChild>
          <Link href="/dashboard/audit-report" target="_blank">
            <FileCheck2 className="mr-2 h-4 w-4" />
            Audit-Bericht erstellen
          </Link>
        </Button>
      </header>
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="grid gap-6 md:grid-cols-2">
            <KpiCard
                title={i18n.availabilityRate}
                value={availabilityRate}
                description={i18n.availabilityRateDescription}
                helpText={`${availableGauges.length} / ${gauges.length} ${i18n.gaugesAreReady}`}
                breakdown={unavailabilityBreakdown}
            />
            <KpiCard
                title={i18n.calibrationCompliance}
                value={calibrationRate}
                description={i18n.calibrationComplianceDescription}
                helpText={`${okGauges.length} / ${activeGauges.length} ${i18n.gaugesAreCompliant}`}
            />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <UpcomingCalibrations gauges={dueSoonGauges} />
            <OverdueCalibrations gauges={overdueGauges} />
            <ServiceStatusCard gauges={inServiceGauges} />
            <BlockedGaugesCard gauges={blockedGauges} />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <GaugeStatusChart gauges={gauges} />
          </div>
          <div className="lg:col-span-2">
            <GaugeTypeChart gauges={gauges} />
          </div>
        </div>
        <div className="grid gap-6">
          <CalibrationHeatmap gauges={gauges} />
        </div>
      </main>
    </div>
  );
}
