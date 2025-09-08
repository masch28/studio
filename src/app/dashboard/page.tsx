
'use client';
import React, { useState, useEffect } from 'react';
import { getAllGauges } from '@/lib/data';
import { GaugeTable } from '@/components/gauge-table';
import { AddGaugeButton } from '@/components/add-gauge-button';
import { Button } from '@/components/ui/button';
import { FileText, Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { UserRole, Permission, Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

interface DashboardPageProps {
    currentUserRole: UserRole;
    permissions?: Permission[];
}

export default function DashboardPage({ currentUserRole, permissions = [] }: DashboardPageProps) {
  const { i18n } = useI18n();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllGauges().then(data => {
        setGauges(data);
        setLoading(false);
    });
  }, []);

  const hasPermission = (permission: Permission) => permissions.includes(permission);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{i18n.inventory}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/report">
              <FileText className="mr-2 h-4 w-4" />
              {i18n.createReport}
            </Link>
          </Button>
          {hasPermission('canCreateEditGauges') && <AddGaugeButton />}
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        ) : (
            <GaugeTable gauges={gauges} permissions={permissions} />
        )}
      </main>
    </div>
  );
}
