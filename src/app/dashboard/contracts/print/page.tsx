

'use client';

import { useEffect, useState } from 'react';
import { getAllServiceContracts } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2, HardHat, FileText, Calendar } from 'lucide-react';
import { format, addYears, isBefore, isPast } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { ServiceContract } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function ContractsPrintPage() {
  const [contracts, setContracts] = useState<ServiceContract[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const data = await getAllServiceContracts();
        setContracts(data);
        setLoading(false);
    }
    fetchData();
  }, []);
  
  const handlePrint = () => {
    window.print();
  }

  const getEndDateDisplay = (contract: ServiceContract) => {
    if (contract.autoRenews) {
        return i18n.autoRenews;
    }
    if (contract.endDate) {
      return format(new Date(contract.endDate), 'P', { locale });
    }
    return 'N/A';
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">Loading print view...</span>
      </div>
    );
  }

  const totalAnnualCost = contracts.reduce((sum, contract) => {
      const isAnnual = contract.autoRenews || !contract.endDate || (!isPast(new Date(contract.startDate)) && !isPast(new Date(contract.endDate ?? '')));
      if (isAnnual) {
          return sum + contract.cost;
      }
      return sum;
  }, 0);

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">Print Preview: Service Contracts</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print List
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">Vertragsübersicht</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(contracts.length))}</p>
            </div>
            <div className="space-y-6">
                {contracts.length > 0 ? (
                contracts.map((contract) => (
                    <Card key={contract.id} className="shadow-none border">
                        <CardHeader>
                            <CardTitle className="text-base">{contract.contractId} - {contract.serviceProvider?.name ?? 'N/A'}</CardTitle>
                            <CardDescription className="text-xs">
                                <span className="flex items-center gap-2">
                                    <Calendar className="h-3 w-3"/>
                                    {format(new Date(contract.startDate), 'P', { locale })} - {getEndDateDisplay(contract)}
                                </span>
                                <span className="font-bold mt-1 block">
                                    {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(contract.cost)}
                                </span>
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                             <h4 className="font-semibold text-sm mb-2">Abgedeckte Prüfmittel</h4>
                             {contract.gauges && contract.gauges.length > 0 ? (
                                <ul className="list-disc pl-5 space-y-1 text-sm">
                                    {contract.gauges.map(gauge => (
                                        <li key={gauge.id}>
                                            <span className="font-medium">{gauge.name}</span> <span className="text-muted-foreground">({gauge.itemNumber})</span>
                                        </li>
                                    ))}
                                </ul>
                             ) : (
                                <p className="text-sm text-muted-foreground">Keine Prüfmittel zugeordnet.</p>
                             )}
                        </CardContent>
                    </Card>
                ))
                ) : (
                    <p className="text-center text-muted-foreground py-12">Keine Verträge gefunden.</p>
                )}

                 <div className="pt-8 mt-8 border-t-2">
                    <div className="flex justify-end items-center text-lg font-bold">
                        <span>Gesamtkosten pro Jahr:</span>
                        <span className="ml-4 text-xl">
                            {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(totalAnnualCost)}
                        </span>
                    </div>
                 </div>
            </div>
        </div>
    </div>
  );
}
