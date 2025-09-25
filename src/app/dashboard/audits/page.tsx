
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';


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

  const plannedAudits = audits.filter(a => a.category === 'Internal Lab' || a.category === 'External Lab');
  const productionAudits = audits.filter(a => a.category === 'Production-accompanying');
  const specialAudits: Audit[] = []; // Placeholder for future special audits category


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
            <Accordion type="multiple" defaultValue={['item-1', 'item-2', 'item-3']} className="w-full space-y-4">
              <AccordionItem value="item-1" className="border-none">
                 <Card className="overflow-hidden">
                    <AccordionTrigger className="w-full p-0 [&[data-state=open]>div>div>svg]:rotate-180">
                      <CardHeader className="flex-row items-center justify-between w-full">
                          <div>
                              <CardTitle>{'Geplante Prüfungen'}</CardTitle>
                              <CardDescription>
                                  {'Eine Liste aller geplanten Labor- und externen Prüfungen.'}
                              </CardDescription>
                          </div>
                      </CardHeader>
                    </AccordionTrigger>
                    <AccordionContent>
                        <CardContent>
                            <AuditsTable audits={plannedAudits} onEdit={handleEdit} />
                        </CardContent>
                    </AccordionContent>
                 </Card>
              </AccordionItem>
              <AccordionItem value="item-2" className="border-none">
                <Card className="overflow-hidden">
                     <AccordionTrigger className="w-full p-0 [&[data-state=open]>div>div>svg]:rotate-180">
                        <CardHeader className="flex-row items-center justify-between w-full">
                            <div>
                                <CardTitle>{'Produktionsbegleitende Prüfungen'}</CardTitle>
                                <CardDescription>
                                    {'Regelmäßige Prüfungen, die während der Produktion stattfinden.'}
                                </CardDescription>
                            </div>
                        </CardHeader>
                    </AccordionTrigger>
                    <AccordionContent>
                        <CardContent>
                            <AuditsTable audits={productionAudits} onEdit={handleEdit} />
                        </CardContent>
                    </AccordionContent>
                </Card>
              </AccordionItem>
               <AccordionItem value="item-3" className="border-none">
                <Card className="overflow-hidden">
                     <AccordionTrigger className="w-full p-0 [&[data-state=open]>div>div>svg]:rotate-180">
                        <CardHeader className="flex-row items-center justify-between w-full">
                            <div>
                                <CardTitle>{'Sonderprüfungen'}</CardTitle>
                                <CardDescription>
                                    {'Außerplanmäßige Prüfungen, die als Reaktion auf spezifische Ereignisse durchgeführt werden.'}
                                </CardDescription>
                            </div>
                        </CardHeader>
                    </AccordionTrigger>
                    <AccordionContent>
                        <CardContent>
                            <AuditsTable audits={specialAudits} onEdit={handleEdit} />
                        </CardContent>
                    </AccordionContent>
                </Card>
              </AccordionItem>
            </Accordion>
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
