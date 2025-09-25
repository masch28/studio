
'use client';
import React, { useState, useEffect } from 'react';
import { getAllAudits } from '@/lib/actions';
import type { Audit } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { Loader2, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuditForm } from '@/components/audit-form';
import { AuditsTable } from '@/components/audits-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';


export default function AuditsPage() {
  const { i18n } = useI18n();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<Audit | undefined>(undefined);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllAudits();
      setAudits(data);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);

  const handleEdit = (audit: Audit) => {
    setSelectedAudit(audit);
    setIsFormOpen(true);
  }

  const handleAdd = () => {
    setSelectedAudit(undefined);
    setIsFormOpen(true);
  }


  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">{'Prüfungen'}</h1>
        </div>
        <div className="flex items-center gap-2">
          {hasPermission('canCreateEditGauges') && (
            <Button onClick={handleAdd}>
                <PlusCircle />
                {'Neue Prüfung'}
            </Button>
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
                    <CardTitle>{'Geplante Prüfungen'}</CardTitle>
                    <CardDescription>
                        {'Eine Liste aller geplanten und abgeschlossenen Prüfungen.'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AuditsTable audits={audits} onEdit={handleEdit} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
    <AuditForm
        audit={selectedAudit}
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSuccess={triggerRefresh}
    />
    </>
  );
}
