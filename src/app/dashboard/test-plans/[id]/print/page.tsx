
'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Calendar, User, Package, FileText, ClipboardCheck, Info, Users, Repeat, AlertCircle, ListChecks, Type, FileArchive, BookCheck, Printer } from 'lucide-react';
import type { TestPlan } from '@/lib/types';
import { getTestPlanById, getCompanyInfo } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export default function TestPlanPrintPage() {
  const params = useParams<{ id: string }>();
  const [testPlan, setTestPlan] = useState<TestPlan | null>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const [planData, companyInfoData] = await Promise.all([
            getTestPlanById(params.id),
            getCompanyInfo()
        ]);
        if (!planData) {
            notFound();
        }
        setTestPlan(planData);
        setCompanyInfo(companyInfoData);
        setLoading(false);
    }
    fetchData();
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  }
  
  const getStatusVariant = (status: string) => {
    switch (status) {
        case 'Active': return 'secondary';
        case 'Archived': return 'outline';
        default: return 'default';
    }
  }

  if (loading || !testPlan) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <>
    <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
          }
        }
      `}</style>
    <div className="bg-background p-4 md:p-8 print:p-0">
        <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
            <div className='flex items-center gap-4'>
                <Button variant="outline" size="icon" asChild>
                    <Link href={`/dashboard/test-plans/${testPlan.id}`}>
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">{i18n.back}</span>
                    </Link>
                </Button>
                 <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {testPlan.name}</h1>
            </div>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                {i18n.print}
            </Button>
        </header>

         <div className="prose-sm dark:prose-invert max-w-none bg-card p-8 rounded-lg shadow-sm print:shadow-none print:p-0 print:bg-transparent print:border-none print:text-xs">
            <header className="not-prose border-b pb-4 mb-6">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-muted-foreground font-semibold uppercase print:text-[10pt]">Prüfplan</p>
                        <h1 className="text-xl font-bold tracking-tight text-foreground print:text-[14pt] mt-1">{testPlan.name}</h1>
                        <div className="flex items-center gap-3 mt-2 text-muted-foreground print:text-[9pt]">
                            <span>ID: <span className="font-mono">{testPlan.planId}</span></span>
                            <Separator orientation="vertical" className="h-4" />
                            <span>Version: <span className="font-mono">{testPlan.version}</span></span>
                             <Separator orientation="vertical" className="h-4" />
                             <span>Status: <Badge variant={getStatusVariant(testPlan.status)} className="text-xs print:font-normal">{testPlan.status}</Badge></span>
                        </div>
                    </div>
                     {companyInfo?.logoUrl && (
                        <div className="relative h-16 w-32">
                            <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                        </div>
                    )}
                </div>
            </header>

            <main className="space-y-6 not-prose">
                <section>
                    <h2 className="text-base font-semibold border-b pb-1 mb-2">1. Stammdaten & Geltungsbereich</h2>
                    <div className="space-y-2 text-sm print:text-[9pt]">
                        <div className="grid grid-cols-2 gap-4"><div className="font-medium text-muted-foreground">Prüfgegenstand:</div><div>{testPlan.testObject}</div></div>
                        <div className="grid grid-cols-2 gap-4"><div className="font-medium text-muted-foreground">Intervall:</div><div>{i18n[testPlan.interval.replace(/-/g, '') as keyof typeof i18n] || testPlan.interval}</div></div>
                        <div className="grid grid-cols-2 gap-4"><div className="font-medium text-muted-foreground">Verantwortlicher:</div><div>{testPlan.responsible?.name ?? 'N/A'}</div></div>
                        {testPlan.description && <div className="grid grid-cols-2 gap-4"><div className="font-medium text-muted-foreground">Beschreibung:</div><div>{testPlan.description}</div></div>}
                    </div>
                </section>
                
                <section>
                    <h2 className="text-base font-semibold border-b pb-1 mb-2">2. Anweisungen & Kriterien</h2>
                    <div className="space-y-4 text-sm print:text-[9pt]">
                        <div><h3 className="font-medium text-muted-foreground flex items-center gap-2"><ListChecks className="h-4 w-4" /> Prüfablauf / Arbeitsschritte</h3><p className="p-2 mt-1 bg-muted/50 rounded-md border whitespace-pre-wrap">{testPlan.methods}</p></div>
                        <div><h3 className="font-medium text-muted-foreground flex items-center gap-2"><ClipboardCheck className="h-4 w-4" /> Akzeptanzkriterien</h3><p className="p-2 mt-1 bg-muted/50 rounded-md border whitespace-pre-wrap">{testPlan.acceptanceCriteria}</p></div>
                        <div><h3 className="font-medium text-muted-foreground flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Maßnahmen bei Abweichung</h3><p className="p-2 mt-1 bg-muted/50 rounded-md border whitespace-pre-wrap">{testPlan.ootActions}</p></div>
                        <div>
                            <h3 className="font-medium text-muted-foreground flex items-center gap-2"><Type className="h-4 w-4" /> Benötigte Prüfmitteltypen</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {testPlan.requiredGaugeTypes.map(type => (
                                    <Badge key={type} variant="secondary" className="print:font-normal">{i18n[(type.replace(/\\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type}</Badge>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section>
                    <h2 className="text-base font-semibold border-b pb-1 mb-2">3. Dokumentation & Referenzen</h2>
                     <div className="space-y-4 text-sm print:text-[9pt]">
                        {testPlan.documentationRequirements && <div><h3 className="font-medium text-muted-foreground flex items-center gap-2"><FileArchive className="h-4 w-4" /> Dokumentationspflicht</h3><p className="p-2 mt-1 bg-muted/50 rounded-md border whitespace-pre-wrap">{testPlan.documentationRequirements}</p></div>}
                        {testPlan.referencedDocuments && <div><h3 className="font-medium text-muted-foreground flex items-center gap-2"><BookCheck className="h-4 w-4" /> Referenzierte Dokumente/Normen</h3><p className="p-2 mt-1 bg-muted/50 rounded-md border whitespace-pre-wrap">{testPlan.referencedDocuments}</p></div>}
                    </div>
                </section>
            </main>
            
            <footer className="not-prose text-center text-[10px] text-gray-500 pt-8 mt-8 border-t">
                Prüfplan {testPlan.planId} (v{testPlan.version}) - Erstellt mit QontrolX am {format(new Date(), 'P p', { locale })}
            </footer>
         </div>
    </div>
    </>
  );
}
