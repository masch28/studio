
import { getAllGauges } from '@/lib/data';
import { GaugeTable } from '@/components/gauge-table';
import { AddGaugeButton } from '@/components/add-gauge-button';
import { Button } from '@/components/ui/button';
import { FileText } from 'lucide-react';
import Link from 'next/link';
import type { UserRole, Permission } from '@/lib/types';
import { de } from '@/lib/i18n';

interface DashboardPageProps {
    currentUserRole: UserRole;
    permissions: Permission[];
}

export default async function DashboardPage({ currentUserRole, permissions = [] }: DashboardPageProps) {
  const gauges = await getAllGauges();
  const hasPermission = (permission: Permission) => permissions.includes(permission);


  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{de.inventory}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/report">
              <FileText className="mr-2 h-4 w-4" />
              {de.createReport}
            </Link>
          </Button>
          {hasPermission('canCreateEditGauges') && <AddGaugeButton />}
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <GaugeTable gauges={gauges} permissions={permissions} />
      </main>
    </div>
  );
}
