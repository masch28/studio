

'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Edit, Trash2, ClipboardCheck, Calendar, User, Settings, Type, ListChecks, Loader2, FileText, Package, AlertCircle, BookCheck, FileArchive, Printer } from 'lucide-react';
import type { TestPlan } from '@/lib/types';
import { getTestPlanById } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { Badge } from '@/components/ui/badge';
import { DeleteTestPlanButton } from '@/components/delete-test-plan-button';
import { EditTestPlanButton } from '@/components/edit-test-plan-button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';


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

  const getStatusVariant = (status: string) => {
    switch (status) {
        case 'Active': return 'secondary';
        case 'Archived': return 'outline';
        default: return 'default';
    }
  }

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/test-plans">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Test Plans</span>
                </Link>
            </Button>
            <div>
                <div className="flex items-center gap-2">
                    <h1 className="text-xl font-semibold tracking-tight">{testPlan.name}</h1>
                    <Badge variant={getStatusVariant(testPlan.status)}>{testPlan.status}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">Prüfplan-ID: {testPlan.planId} (v{testPlan.version})</p>
            </div>
        </div>
        {hasPermission('canCreateEditGauges') && (
            <div className='flex items-center gap-2'>
                <Button variant="outline" asChild>
                  <Link href={`/dashboard/test-plans/${testPlan.id}/print`} target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.print}
                  </Link>
                </Button>
                <EditTestPlanButton testPlan={testPlan} onTestPlanUpdate={triggerRefresh} />
                <DeleteTestPlanButton testPlanId={testPlan.id} onActionSuccess={triggerRefresh} redirectOnDelete/>
            </div>
        )}
      </header>
       <main className="flex-1 space-y-4 overflow-auto p-4 sm:p-6">
            <Accordion type="multiple" defaultValue={['item-1', 'item-2', 'item-3']} className="w-full space-y-4">
              <AccordionItem value="item-1" className="border-none">
                 <Card>
                    <CardHeader>
                        <AccordionTrigger className="p-0 hover:no-underline">
                             <CardTitle>Stammdaten & Geltungsbereich</CardTitle>
                        </AccordionTrigger>
                        <CardDescription className="pt-2">Grundlegende Informationen und Anwendungsbereich dieses Prüfplans.</CardDescription>
                    </CardHeader>
                    <AccordionContent>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                <Package className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Prüfgegenstand</p>
                                    <p className="font-medium">{testPlan.testObject}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                    <Calendar className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Intervall</p>
                                        <p className="font-medium capitalize">{i18n[testPlan.interval.replace(/-/g, '') as keyof typeof i18n] || testPlan.interval}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                    <User className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Verantwortlicher</p>
                                        <p className="font-medium">{testPlan.responsible?.name ?? 'N/A'}</p>
                                    </div>
                                </div>
                            </div>
                            {testPlan.description && (
                                <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground pl-1">Beschreibung</p>
                                    <p className="text-sm p-3 bg-background rounded-lg border">{testPlan.description}</p>
                                </div>
                            )}
                        </CardContent>
                    </AccordionContent>
                 </Card>
              </AccordionItem>

              <AccordionItem value="item-2" className="border-none">
                 <Card>
                    <CardHeader>
                        <AccordionTrigger className="p-0 hover:no-underline">
                             <CardTitle>Anweisungen & Kriterien</CardTitle>
                        </AccordionTrigger>
                         <CardDescription className="pt-2">Detaillierte Anweisungen zur Durchführung der Prüfung.</CardDescription>
                    </CardHeader>
                    <AccordionContent>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><ListChecks className='h-4 w-4'/> Prüfablauf / Arbeitsschritte</p>
                                <p className="text-sm p-3 bg-background rounded-lg border whitespace-pre-wrap">{testPlan.methods}</p>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><ClipboardCheck className='h-4 w-4'/> Akzeptanzkriterien (Sollwerte)</p>
                                <p className="text-sm p-3 bg-background rounded-lg border whitespace-pre-wrap">{testPlan.acceptanceCriteria}</p>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><AlertCircle className='h-4 w-4'/> Maßnahmen bei Abweichung</p>
                                <p className="text-sm p-3 bg-background rounded-lg border whitespace-pre-wrap">{testPlan.ootActions}</p>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Type className='h-4 w-4' /> Benötigte Prüfmitteltypen</p>
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {testPlan.requiredGaugeTypes.map(type => (
                                        <Badge key={type} variant="secondary">{i18n[(type.replace(/\\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type}</Badge>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </AccordionContent>
                 </Card>
              </AccordionItem>
              
               <AccordionItem value="item-3" className="border-none">
                 <Card>
                    <CardHeader>
                        <AccordionTrigger className="p-0 hover:no-underline">
                           <CardTitle>Dokumentation & Referenzen</CardTitle>
                        </AccordionTrigger>
                    </CardHeader>
                     <AccordionContent>
                        <CardContent className="space-y-6">
                            {testPlan.documentationRequirements && (
                                <div className="space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><FileArchive className='h-4 w-4'/> Dokumentationspflicht</p>
                                    <p className="text-sm p-3 bg-background rounded-lg border whitespace-pre-wrap">{testPlan.documentationRequirements}</p>
                                </div>
                            )}
                            {testPlan.referencedDocuments && (
                                <div className="space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><BookCheck className='h-4 w-4'/> Referenzierte Dokumente/Normen</p>
                                    <p className="text-sm p-3 bg-background rounded-lg border whitespace-pre-wrap">{testPlan.referencedDocuments}</p>
                                </div>
                            )}
                        </CardContent>
                    </AccordionContent>
                 </Card>
              </AccordionItem>
            </Accordion>
       </main>
    </div>
  );
}
