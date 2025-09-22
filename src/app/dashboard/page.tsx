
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

export default function DashboardPage() {
  const { i18n } = useI18n();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [printUrl, setPrintUrl] = useState('/dashboard/report/print');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllGauges();
      setGauges(data);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);


  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className='flex items-center gap-4'>
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">{i18n.inventory}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href={printUrl} target='_blank'>
              <Printer className="mr-2 h-4 w-4" />
              {i18n.printList}
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/report">
              <FileText className="mr-2 h-4 w-4" />
              {i18n.createReport}
            </Link>
          </Button>
          {hasPermission('canCreateEditGauges') && <AddGaugeButton onGaugeAdd={triggerRefresh} />}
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
                    <GaugeTable gauges={gauges} onFilterChange={setPrintUrl} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
  );
}
