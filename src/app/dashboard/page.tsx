

'use client';
import React, { useState, useEffect } from 'react';
import { getAllGauges } from '@/lib/actions';
import { GaugeTable } from '@/components/gauge-table';
import { AddGaugeButton } from '@/components/add-gauge-button';
import { Button } from '@/components/ui/button';
import { FileText, Loader2, Printer } from 'lucide-react';
import Link from 'next/link';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { GaugeForm } from '@/components/gauge-form';

export default function DashboardPage() {
  const { i18n } = useI18n();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [gaugeToDuplicate, setGaugeToDuplicate] = useState<Gauge | undefined>(undefined);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllGauges();
      setGauges(data);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);
  
  const handleDuplicate = (gauge: Gauge) => {
    setGaugeToDuplicate(gauge);
    setIsFormOpen(true);
  }

  const handleFormOpenChange = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
      setGaugeToDuplicate(undefined);
    }
  }
  
  const handleSuccess = () => {
    triggerRefresh();
    handleFormOpenChange(false);
  }


  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className='flex items-center gap-4'>
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">{i18n.inventory}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/report">
              <FileText className="mr-2 h-4 w-4" />
              {i18n.createReport}
            </Link>
          </Button>
          {hasPermission('canCreateEditGauges') && <AddGaugeButton onGaugeAdd={() => {
            setGaugeToDuplicate(undefined);
            setIsFormOpen(true);
          }} />}
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        ) : (
            <Card className="overflow-auto">
                <CardHeader>
                    <CardTitle>{i18n.gaugeInventory}</CardTitle>
                    <CardDescription>{i18n.gaugeInventoryDescription}</CardDescription>
                </CardHeader>
                <CardContent>
                    <GaugeTable gauges={gauges} onDuplicate={handleDuplicate} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
     {hasPermission('canCreateEditGauges') && (
        <GaugeForm
            open={isFormOpen}
            onOpenChange={handleFormOpenChange}
            onSuccess={handleSuccess}
            gaugeToDuplicate={gaugeToDuplicate}
        />
     )}
    </>
  );
}
