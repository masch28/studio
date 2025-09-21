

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
import { Printer, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';


export default function CorporationsPage() {
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { i18n } = useI18n();
  const { refreshKey } = useRefresh();

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const data = await getAllCorporations();
        setCorporations(data);
        setLoading(false);
    }
    fetchData();
  }, [refreshKey]);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <h1 className="text-xl font-semibold">{i18n.serviceProviders}</h1>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
                <Link href="/dashboard/service-providers/print" target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.printList}
                </Link>
            </Button>
            {hasPermission('canManageServiceProviders') && (
                <AddServiceProviderButton />
            )}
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
                    <CardTitle>{i18n.serviceProvidersList}</CardTitle>
                    <CardDescription>{i18n.serviceProvidersDescription}</CardDescription>
                </CardHeader>
                <CardContent>
                    <CorporationTable corporations={corporations} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
  );
}
