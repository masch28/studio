'use client';
import React, { useState, useEffect } from 'react';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { Loader2, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';
import Link from 'next/link';
import { BegehungenTable } from '@/components/begehungen-table';
import type { Begehung } from '@/lib/types';
import { getAllBegehungen } from '@/lib/actions';


export default function BegehungenPage() {
  const { i18n } = useI18n();
  const [begehungen, setBegehungen] = useState<Begehung[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { refreshKey } = useRefresh();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllBegehungen();
      setBegehungen(data);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);

  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">{'Begehungen'}</h1>
        </div>
        <div className="flex items-center gap-2">
            <Button asChild>
                <Link href="/dashboard/begehungen/new">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Neue Begehung
                </Link>
            </Button>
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
                    <CardTitle>Alle Begehungen</CardTitle>
                    <CardDescription>
                        Eine Liste aller durchgeführten Begehungen und Sicherheitsaudits.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <BegehungenTable begehungen={begehungen} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
    </>
  );
}
