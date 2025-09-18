

'use client';

import { useEffect, useState } from 'react';
import { getAllServiceContracts } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format, addYears, isBefore } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { ServiceContract } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';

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

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">Loading print view...</span>
      </div>
    );
  }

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
                <h1 className="text-2xl font-bold">{i18n.contracts}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(contracts.length))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{i18n.contractId}</TableHead>
                                <TableHead>{i18n.serviceProvider}</TableHead>
                                <TableHead>{i18n.startDate}</TableHead>
                                <TableHead>{i18n.endDate}</TableHead>
                                <TableHead>{i18n.cost}</TableHead>
                                <TableHead>{i18n.associatedGauges}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {contracts.length > 0 ? (
                            contracts.map((contract) => (
                                <TableRow key={contract.id}>
                                    <TableCell>{contract.contractId}</TableCell>
                                    <TableCell>{contract.serviceProvider?.name ?? 'N/A'}</TableCell>
                                    <TableCell>{format(new Date(contract.startDate), 'P', { locale })}</TableCell>
                                    <TableCell>{getEndDateDisplay(contract)}</TableCell>
                                    <TableCell>{new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(contract.cost)}</TableCell>
                                    <TableCell>{contract.gauges?.length ?? 0}</TableCell>
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center h-24">
                                No contracts found.
                                </TableCell>
                            </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
