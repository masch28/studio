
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
        <span className="ml-4">Loading print view...</span>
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
                        <span className="sr-only">Back</span>
                    </Link>
                </Button>
                 <h1 className="text-2xl font-bold tracking-tight">Print Preview: Contract {contract.contractId}</h1>
            </div>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                Print
            </Button>
        </header>

         <div className="prose dark:prose-invert max-w-none bg-card p-8 sm:p-12 rounded-lg shadow-sm print:shadow-none print:p-0 print:bg-transparent print:border-none">
            <header className="not-prose text-center border-b pb-8 mb-12">
                <FileText className="h-12 w-12 mx-auto text-primary mb-4" />
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Servicevertrag: {contract.contractId}</h1>
                <p className="mt-2 text-lg text-muted-foreground">{contract.serviceProvider.name}</p>
                 {companyInfo?.logoUrl && (
                    <div className="relative h-16 w-32 mt-4 mx-auto">
                        <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                    </div>
                )}
            </header>

            <main className="space-y-8 not-prose">
                <section>
                    <h2 className="text-xl font-semibold border-b pb-2 mb-4">Vertragsdetails</h2>
                    <div className="space-y-4">
                        <div className="flex justify-between text-sm">
                            <span className="font-medium text-muted-foreground">{i18n.serviceProvider}</span>
                            <span className='font-mono'>{contract.serviceProvider.name}</span>
                        </div>
                         <div className="flex justify-between text-sm">
                            <span className="font-medium text-muted-foreground">{i18n.startDate}</span>
                            <span className='font-mono'>{format(new Date(contract.startDate), 'P', { locale })}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="font-medium text-muted-foreground">{i18n.endDate}</span>
                            <span className='font-mono'>{getEndDateDisplay(contract)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="font-medium text-muted-foreground">{i18n.cost}</span>
                            <span className='font-mono'>{new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(contract.cost)}</span>
                        </div>
                    </div>
                </section>
                
                {contract.notes && (
                    <section>
                        <h2 className="text-xl font-semibold border-b pb-2 mb-2">Notizen</h2>
                        <p className="text-sm p-3 bg-muted/50 rounded-lg border">{contract.notes}</p>
                    </section>
                )}
                
                <section>
                    <h2 className="text-xl font-semibold border-b pb-2 mb-4">Abgedeckte Prüfmittel ({contract.gauges?.length ?? 0})</h2>
                     <ul className="space-y-3">
                        {contract.gauges?.map(gauge => (
                            <li key={gauge.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                <div className='flex items-center gap-3'>
                                    <HardHat className='h-5 w-5 text-muted-foreground' />
                                    <div>
                                        <p className="font-medium text-sm">{gauge.name}</p>
                                        <p className="text-xs text-muted-foreground">{gauge.itemNumber}</p>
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
                        <h2 className="text-xl font-semibold border-b pb-2 mb-4">Dokumente</h2>
                        <ul className="space-y-3">
                            {contract.documents.map((doc) => (
                                <li key={doc.url} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                                    <FileArchive className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                        <span className="text-sm font-medium">{doc.name}</span>
                                        <p className="text-xs text-muted-foreground">
                                            Hochgeladen von {doc.uploadedBy} am {format(new Date(doc.uploadedAt), 'P', { locale })}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </main>
            
            <footer className="not-prose text-center text-xs text-gray-500 pt-8 mt-12 border-t">
                Service Contract {contract.contractId} - Generated by QontrolX on {format(new Date(), 'P p', { locale })}
            </footer>
         </div>
    </div>
  );
}
