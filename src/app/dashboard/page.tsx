
import { getAllGauges } from '@/lib/data';
import { GaugeTable } from '@/components/gauge-table';
import { AddGaugeButton } from '@/components/add-gauge-button';
import { Button } from '@/components/ui/button';
import { Printer, Database } from 'lucide-react';
import Link from 'next/link';
import type { GaugeStatus } from '@/lib/types';
import { SeedButton } from '@/components/seed-button';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: {
    status?: GaugeStatus;
  };
}) {
  const gauges = await getAllGauges();
  const initialStatusFilter = searchParams?.status;

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">Inventory</h1>
        <div className="flex items-center gap-2">
           <SeedButton />
          <Button variant="outline" asChild>
            <Link href="/dashboard/report">
              <Printer className="mr-2 h-4 w-4" />
              Print Report
            </Link>
          </Button>
          <AddGaugeButton />
        </div>
      </header>
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <GaugeTable gauges={gauges} initialStatusFilter={initialStatusFilter} />
      </div>
    </div>
  );
}
