import { getAllGauges } from '@/lib/data';
import { GaugeTable } from '@/components/gauge-table';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';

export default async function DashboardPage() {
  const gauges = await getAllGauges();

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">Inventory</h1>
        <Button>
          <PlusCircle />
          Add Gauge
        </Button>
      </header>
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <GaugeTable gauges={gauges} />
      </div>
    </div>
  );
}
