
'use client';
import { useState, useEffect } from 'react';
import { getAllGauges } from '@/lib/actions';
import { GaugeStatusChart } from '@/components/gauge-status-chart';
import { GaugeTypeChart } from '@/components/gauge-type-chart';
import { UpcomingCalibrations } from '@/components/upcoming-calibrations';
import { OverdueCalibrations } from '@/components/overdue-calibrations';
import { useI18n } from '@/hooks/use-i18n';
import type { Gauge } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { ServiceStatusCard } from '@/components/service-status-card';
import { BlockedGaugesCard } from '@/components/blocked-gauges-card';
import { KpiCard } from '@/components/kpi-card';


export default function OverviewPage() {
  const { i18n } = useI18n();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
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

  const totalGauges = gauges.length;
  
  // Availability: Gauges that are not explicitly blocked or out for service.
  const availableForUse = totalGauges - blockedGauges.length - inServiceGauges.length;
  const availabilityRate = totalGauges > 0 ? (availableForUse / totalGauges) * 100 : 0;

  // Compliance: Of the gauges available for use, how many are actually compliant (OK or Due Soon)
  const compliantGauges = okGauges.length + dueSoonGauges.length;
  const calibrationRate = availableForUse > 0 ? (compliantGauges / availableForUse) * 100 : 0;
  

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{i18n.dashboardOverview}</h1>
      </header>
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="grid gap-6 md:grid-cols-2">
            <KpiCard
                title={i18n.availabilityRate}
                value={availabilityRate}
                description={i18n.availabilityRateDescription}
                helpText={`${availableForUse} / ${totalGauges} ${i18n.gaugesAreReady}`}
            />
            <KpiCard
                title={i18n.calibrationCompliance}
                value={calibrationRate}
                description={i18n.calibrationComplianceDescription}
                helpText={`${compliantGauges} / ${availableForUse} ${i18n.gaugesAreCompliant}`}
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
      </main>
    </div>
  );
}
