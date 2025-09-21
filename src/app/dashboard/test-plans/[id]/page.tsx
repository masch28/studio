
'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Edit, Trash2, ClipboardCheck, Calendar, User, Settings, Type, ListChecks, Loader2 } from 'lucide-react';
import type { TestPlan } from '@/lib/types';
import { getTestPlanById } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { Badge } from '@/components/ui/badge';
import { DeleteTestPlanButton } from '@/components/delete-test-plan-button';
import { EditTestPlanButton } from '@/components/edit-test-plan-button';
import { SidebarTrigger } from '@/components/ui/sidebar';


export default function TestPlanDetailPage() {
  const params = useParams<{ id: string }>();
  const [testPlan, setTestPlan] = useState<TestPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { i18n, language } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  
  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const planData = await getTestPlanById(params.id);
        if(!planData) {
            notFound();
        }
        setTestPlan(planData);
        setLoading(false);
    }
    fetchData();
  }, [params.id, refreshKey]);

  if (loading || !testPlan) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/test-plans">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Test Plans</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">Prüfplan: {testPlan.planId}</h1>
                <p className="text-sm text-muted-foreground">{testPlan.name}</p>
            </div>
        </div>
        {hasPermission('canCreateEditGauges') && (
            <div className='flex items-center gap-2'>
                <EditTestPlanButton testPlan={testPlan} onTestPlanUpdate={triggerRefresh} />
                <DeleteTestPlanButton testPlanId={testPlan.id} onActionSuccess={triggerRefresh} redirectOnDelete/>
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
            <Card>
                <CardHeader>
                    <CardTitle>Test Plan Summary</CardTitle>
                    <CardDescription>Key details for this test plan.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">Test Plan ID</p>
                            <p className="font-medium">{testPlan.planId}</p>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <Calendar className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Interval</p>
                                <p className="font-medium capitalize">{i18n[testPlan.interval.replace(/-/g, '') as keyof typeof i18n] || testPlan.interval}</p>
                            </div>
                        </div>
                         <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <User className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Responsible</p>
                                <p className="font-medium">{testPlan.responsible?.name ?? 'N/A'}</p>
                            </div>
                        </div>
                    </div>
                    {testPlan.description && (
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground pl-1">Description</p>
                            <p className="text-sm p-3 bg-background rounded-lg border">{testPlan.description}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Test Methods & Requirements</CardTitle>
                </CardHeader>
                 <CardContent className="space-y-4">
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><ListChecks className='h-4 w-4'/> Prüfmethoden / Produktionsschritte</p>
                        <p className="text-sm p-3 bg-background rounded-lg border whitespace-pre-wrap">{testPlan.methods}</p>
                    </div>
                     <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Type className='h-4 w-4' /> Required Gauge Types</p>
                        <div className="flex flex-wrap gap-2 pt-2">
                            {testPlan.requiredGaugeTypes.map(type => (
                                <Badge key={type} variant="secondary">{i18n[(type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type}</Badge>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
       </main>
    </div>
  );
}
