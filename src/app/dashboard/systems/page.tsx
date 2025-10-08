
'use client';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2, Printer } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import type { PlantSystem } from '@/lib/types';
import { getAllSystems } from '@/lib/actions';
import { SystemsTable } from '@/components/systems-table';
import { AddSystemButton } from '@/components/add-system-button';
import Link from 'next/link';

export default function SystemsPage() {
  const { i18n } = useI18n();
  const [systems, setSystems] = useState<PlantSystem[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllSystems();
      setSystems(data);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);


  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">Anlageninventar</h1>
        </div>
         <div className="flex items-center gap-2">
             <Button variant="outline" asChild>
                <Link href="/dashboard/systems/print" target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.printList}
                </Link>
            </Button>
            {hasPermission('canCreateEditGauges') && (
                <AddSystemButton onSystemAdd={triggerRefresh} />
            )}
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        ) : (
            <Card>
                <CardHeader>
                    <CardTitle>Anlageninventar</CardTitle>
                    <CardDescription>
                        Eine Übersicht über alle prüfpflichtigen Anlagen.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <SystemsTable systems={systems} onActionSuccess={triggerRefresh} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
  );
}
