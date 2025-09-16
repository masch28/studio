
'use client';
import { getAllCorporations } from '@/lib/actions';
import { CorporationTable } from '@/components/corporation-table';
import { AddServiceProviderButton } from '@/components/add-service-provider-button';
import { usePermissions } from '@/hooks/use-permissions';
import { useState, useEffect } from 'react';
import type { Corporation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Printer } from 'lucide-react';


export default function CorporationsPage() {
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const { hasPermission } = usePermissions();
  const { i18n } = useI18n();
  const { refreshKey } = useRefresh();

  useEffect(() => {
    async function fetchData() {
        const data = await getAllCorporations();
        setCorporations(data);
    }
    fetchData();
  }, [refreshKey]);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{i18n.serviceProviders}</h1>
        <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
                <Link href="/dashboard/service-providers/print" target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    Print List
                </Link>
            </Button>
            {hasPermission('canManageServiceProviders') && (
                <AddServiceProviderButton />
            )}
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <CorporationTable corporations={corporations} />
      </main>
    </div>
  );
}
