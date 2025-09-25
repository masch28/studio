

'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Loader2, Calendar, User, Package, FileText, Building, ClipboardCheck, Info, Users, Repeat } from 'lucide-react';
import type { Audit } from '@/lib/types';
import { getAuditById } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { EditAuditButton } from '@/components/edit-audit-button';
import { DeleteAuditButton } from '@/components/delete-audit-button';


export default function AuditDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { i18n, language } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  const locale = language === 'de' ? de : enUS;
  
  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const auditData = await getAuditById(params.id);
        if(!auditData) {
            notFound();
        }
        setAudit(auditData);
        setLoading(false);
    }
    fetchData();
  }, [params.id, refreshKey]);

  if (loading || !audit) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const categoryKey = audit.category.toLowerCase().replace(/\s+/g, '').replace('-', '') as keyof typeof i18n;
  const translatedCategory = i18n[categoryKey] || audit.category;

  const getStatusVariant = (status: string) => {
    switch (status) {
        case 'Completed': return 'secondary';
        case 'Overdue': return 'destructive';
        default: return 'default';
    }
  }

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Button variant="outline" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
            </Button>
            <div>
                 <div className="flex items-center gap-2">
                    <h1 className="text-xl font-semibold tracking-tight">Prüfung: {audit.testPlan?.name || audit.category}</h1>
                    <Badge variant={getStatusVariant(audit.status)}>{audit.status}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">Details zur geplanten Prüfung</p>
            </div>
        </div>
        {hasPermission('canCreateEditGauges') && (
            <div className='flex items-center gap-2'>
                <EditAuditButton audit={audit} onAuditUpdate={triggerRefresh} />
                <DeleteAuditButton auditId={audit.id} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
            <Card>
                <CardHeader>
                    <CardTitle>Prüfungsdetails</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">Kategorie</p>
                            <p className="font-medium">{translatedCategory}</p>
                        </div>
                    </div>
                    {audit.department && (
                        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <Building className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Abteilung</p>
                                <p className="font-medium">{audit.department}</p>
                            </div>
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                             {audit.dueDate ? <Calendar className="h-5 w-5 text-muted-foreground" /> : <Repeat className="h-5 w-5 text-muted-foreground" />}
                            <div>
                                <p className="text-sm text-muted-foreground">{audit.dueDate ? 'Fälligkeitsdatum' : 'Intervall / Auslöser'}</p>
                                <p className="font-medium">{audit.dueDate ? format(new Date(audit.dueDate), 'P', { locale }) : audit.interval}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <User className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Verantwortlicher</p>
                                <p className="font-medium">{audit.responsible?.name || 'N/A'}</p>
                            </div>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {audit.gauge && (
                             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                <Package className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Prüfmittel</p>
                                    <p className="font-medium">{audit.gauge.name} ({audit.gauge.itemNumber})</p>
                                </div>
                            </div>
                        )}
                        {audit.product && (
                             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                <FileText className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Produkt/Charge</p>
                                    <p className="font-medium">{audit.product}</p>
                                </div>
                            </div>
                        )}
                    </div>
                     {audit.customer && (
                        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <Users className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Kunde</p>
                                <p className="font-medium">{audit.customer.name}</p>
                            </div>
                        </div>
                    )}
                     {audit.testPlan && (
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground pl-1">Prüfplan</p>
                            <Link href={`/dashboard/test-plans/${audit.testPlan.id}`} className="block p-3 bg-background rounded-lg border hover:bg-accent/50">
                                <p className="font-medium">{audit.testPlan.name}</p>
                                <p className="text-xs text-muted-foreground">{audit.testPlan.planId}</p>
                            </Link>
                        </div>
                    )}
                    {audit.notes && (
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground pl-1">Notizen</p>
                            <p className="text-sm p-3 bg-background rounded-lg border">{audit.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>
       </main>
    </div>
  );
}
