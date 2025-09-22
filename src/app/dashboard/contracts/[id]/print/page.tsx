
'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { format, addYears, isBefore } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Building, Calendar, FileText, Banknote, HardHat, FileArchive, Printer, Loader2 } from 'lucide-react';
import type { ServiceContract } from '@/lib/types';
import { getServiceContractById, getCompanyInfo } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import Image from 'next/image';

export default function ContractPrintPage() {
  const params = useParams<{ id: string }>();
  const [contract, setContract] = useState<ServiceContract | null>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const [contractData, companyInfoData] = await Promise.all([
            getServiceContractById(params.id),
            getCompanyInfo()
        ]);
        if (!contractData) {
            notFound();
        }
        setContract(contractData);
        setCompanyInfo(companyInfoData);
        setLoading(false);
    }
    fetchData();
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  }

  const getEndDateDisplay = (contract: ServiceContract) => {
    if (contract.autoRenews) {
        const now = new Date();
        const startDate = new Date(contract.startDate);
        let nextRenewalDate = new Date(startDate);
        while (isBefore(nextRenewalDate, now)) {
          nextRenewalDate = addYears(nextRenewalDate, 1);
        }
        return `${format(nextRenewalDate, 'P', { locale })} (${i18n.autoRenews})`;
    }
    if (contract.endDate) {
      return format(new Date(contract.endDate), 'P', { locale });
    }
    return 'N/A';
  };

  if (loading || !contract) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <div className="bg-background p-4 md:p-8 print:p-0">
        <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
            <div className='flex items-center gap-4'>
                <Button variant="outline" size="icon" asChild>
                    <Link href={`/dashboard/contracts/${contract.id}`}>
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">{i18n.back}</span>
                    </Link>
                </Button>
                 <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.contractId} {contract.contractId}</h1>
            </div>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                {i18n.print}
            </Button>
        </header>

         <div className="prose-sm dark:prose-invert max-w-none bg-card p-6 rounded-lg shadow-sm print:shadow-none print:p-0 print:bg-transparent print:border-none print:text-xs">
            <header className="not-prose border-b pb-4 mb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-foreground">Servicevertrag: {contract.contractId}</h1>
                        <p className="text-base text-muted-foreground">{contract.serviceProvider.name}</p>
                    </div>
                     {companyInfo?.logoUrl && (
                        <div className="relative h-12 w-24">
                            <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                        </div>
                    )}
                </div>
            </header>

            <main className="space-y-4 not-prose">
                <section>
                    <h2 className="text-base font-semibold border-b pb-1 mb-2">Vertragsdetails</h2>
                    <div className="space-y-1">
                        <div className="flex justify-between"><span className="font-medium text-muted-foreground">{i18n.serviceProvider}</span><span>{contract.serviceProvider.name}</span></div>
                         <div className="flex justify-between"><span className="font-medium text-muted-foreground">{i18n.startDate}</span><span>{format(new Date(contract.startDate), 'P', { locale })}</span></div>
                        <div className="flex justify-between"><span className="font-medium text-muted-foreground">{i18n.endDate}</span><span>{getEndDateDisplay(contract)}</span></div>
                        <div className="flex justify-between"><span className="font-medium text-muted-foreground">{i18n.cost}</span><span>{new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(contract.cost)}</span></div>
                    </div>
                </section>
                
                {contract.notes && (
                    <section>
                        <h2 className="text-base font-semibold border-b pb-1 mb-2">{i18n.notes}</h2>
                        <p className="p-2 bg-muted/50 rounded-md border">{contract.notes}</p>
                    </section>
                )}
                
                <section>
                    <h2 className="text-base font-semibold border-b pb-1 mb-2">{i18n.coveredGaugesTitle.replace('{count}', String(contract.gauges?.length ?? 0))}</h2>
                     <ul className="space-y-1">
                        {contract.gauges?.map(gauge => (
                            <li key={gauge.id} className="flex items-center justify-between p-1.5 bg-muted/50 rounded-md">
                                <div className='flex items-center gap-2'>
                                    <HardHat className='h-4 w-4 text-muted-foreground' />
                                    <div>
                                        <p className="font-medium">{gauge.name}</p>
                                        <p className="text-muted-foreground">{gauge.itemNumber}</p>
                                    </div>
                                </div>
                            </li>
                        ))}
                         {contract.gauges?.length === 0 && (
                            <p className="text-center text-muted-foreground py-4">Keine Prüfmittel zugeordnet.</p>
                        )}
                    </ul>
                </section>

                {contract.documents && contract.documents.length > 0 && (
                    <section>
                        <h2 className="text-base font-semibold border-b pb-1 mb-2">Dokumente</h2>
                        <ul className="space-y-1">
                            {contract.documents.map((doc) => (
                                <li key={doc.url} className="flex items-start gap-2 p-1.5 bg-muted/50 rounded-md">
                                    <FileArchive className="h-4 w-4 text-muted-foreground mt-0.5" />
                                    <div>
                                        <span className="font-medium">{doc.name}</span>
                                        <p className="text-muted-foreground text-[10px]">
                                            Hochgeladen von {doc.uploadedBy} am {format(new Date(doc.uploadedAt), 'P', { locale })}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </main>
            
            <footer className="not-prose text-center text-[10px] text-gray-500 pt-4 mt-6 border-t">
                Service Contract {contract.contractId} - Generated by QontrolX on {format(new Date(), 'P p', { locale })}
            </footer>
         </div>
    </div>
  );
}
