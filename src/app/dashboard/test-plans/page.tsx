

'use client';
import React, { useState, useEffect } from 'react';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { Loader2, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TestPlanForm } from '@/components/test-plan-form';
import { TestPlansTable } from '@/components/test-plans-table';
import type { TestPlan } from '@/lib/types';
import { getAllTestPlans } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function TestPlansPage() {
  const { i18n } = useI18n();
  const [testPlans, setTestPlans] = useState<TestPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const data = await getAllTestPlans();
        setTestPlans(data);
        setLoading(false);
    }
    fetchData();
  }, [refreshKey]);


  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <h1 className="text-xl font-semibold">{i18n.testplans}</h1>
        </div>
        <div className="flex items-center gap-2">
          {hasPermission('canCreateEditGauges') && (
            <Button onClick={() => setIsFormOpen(true)}>
                <PlusCircle />
                Neuen Prüfplan erstellen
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
                    <CardTitle>Test Plans</CardTitle>
                    <CardDescription>
                        A list of all standardized test plans for recurring quality checks.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <TestPlansTable testPlans={testPlans} onActionSuccess={triggerRefresh} />
                </CardContent>
            </Card>
        )}
      </main>
    </div>
    <TestPlanForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSuccess={triggerRefresh}
    />
    </>
  );
}
