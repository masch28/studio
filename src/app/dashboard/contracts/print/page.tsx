

'use client';

import { useEffect, useState } from 'react';
import { getAllServiceContracts } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Printer, Loader2, HardHat, FileText, Calendar } from 'lucide-react';
import { format, addYears, isBefore, isPast } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { ServiceContract } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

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
        <span className="ml-4">{i18n.loadingPrintView}...</span>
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
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.serviceContracts}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose-sm dark:prose-invert max-w-none">
             <div className="mb-4">
                <h1 className="text-xl font-bold">Vertragsübersicht</h1>
                <p className="text-xs text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(contracts.length))}</p>
            </div>
            <div className="border rounded-md">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Vertragsdetails</TableHead>
                            <TableHead>Laufzeit</TableHead>
                            <TableHead className="text-right">Kosten/Jahr</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {contracts.length > 0 ? (
                        contracts.map((contract) => (
                            <TableRow key={contract.id}>
                                <TableCell className="align-top">
                                    <div className="font-bold">{contract.contractId} - {contract.serviceProvider?.name ?? 'N/A'}</div>
                                    <div className="text-xs text-muted-foreground pl-2 mt-1">
                                        {contract.gauges && contract.gauges.length > 0 ? (
                                            <ul className="list-disc pl-4">
                                                {contract.gauges.map(gauge => (
                                                    <li key={gauge.id}>
                                                        {gauge.name} <span className="text-gray-400">({gauge.itemNumber})</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p>Keine Prüfmittel zugeordnet.</p>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="align-top">
                                    <div>{format(new Date(contract.startDate), 'P', { locale })} -</div>
                                    <div>{getEndDateDisplay(contract)}</div>
                                </TableCell>
                                <TableCell className="text-right align-top font-mono">
                                    {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(contract.cost)}
                                </TableCell>
                            </TableRow>
                        ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center h-24">Keine Verträge gefunden.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                    <TableFooter>
                        <TableRow>
                            <TableCell colSpan={2} className="text-right font-bold text-base">Gesamtkosten pro Jahr:</TableCell>
                            <TableCell className="text-right font-bold text-base font-mono">
                                {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(totalAnnualCost)}
                            </TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
            </div>
        </div>
    </div>
  );
}
