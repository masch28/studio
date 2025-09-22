

'use client';

import { useEffect, useState } from 'react';
import { getAllGauges } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Wrench, Loader2, Printer } from 'lucide-react';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

export default function ServicePrintPage() {
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const data = await getAllGauges();
        const serviceGauges = data.filter(g => g.status === 'In Service');
        setGauges(serviceGauges);
        setLoading(false);
    }
    fetchData();
  }, []);
  
  const getReplacementInfo = (gauge: Gauge) => {
    if (gauge.replacementGaugeId === 'provider-replacement') {
        return i18n.providedByProvider;
    }
    if (gauge.replacementGauge) {
        return (
             <div>
                <div className="font-medium">{gauge.replacementGauge.name}</div>
                <div className="text-sm text-muted-foreground">{gauge.replacementGauge.itemNumber}</div>
            </div>
        )
    }
    return i18n.none;
  }
  
  const handlePrint = () => {
    window.print();
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.gaugesOutForService}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.gaugesOutForService}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(gauges.length))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>{i18n.gauge}</TableHead>
                        <TableHead>{i18n.serviceProvider}</TableHead>
                        <TableHead>{i18n.sentDate}</TableHead>
                        <TableHead>{i18n.expectedReturn}</TableHead>
                        <TableHead>{i18n.trackingNumber}</TableHead>
                        <TableHead>{i18n.replacementGauge}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {gauges.length > 0 ? (
                        gauges.map((gauge) => {
                            const isReturnDateOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < new Date() && !isToday(new Date(gauge.expectedReturnDate));
                            return (
                                <TableRow 
                                    key={gauge.id}
                                    className={cn(isReturnDateOverdue && "text-destructive")}
                                >
                                <TableCell>
                                    <div className="font-medium">{gauge.name}</div>
                                    <div className="text-sm text-muted-foreground print:text-black">{gauge.itemNumber}</div>
                                </TableCell>
                                <TableCell>{gauge.serviceProvider?.name ?? 'N/A'}</TableCell>
                                <TableCell>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'P', { locale }) : 'N/A'}</TableCell>
                                <TableCell className={cn(isReturnDateOverdue && "font-bold")}>
                                    {gauge.expectedReturnDate ? format(new Date(gauge.expectedReturnDate), 'P', { locale }) : 'N/A'}
                                    {isReturnDateOverdue && (
                                        <div className="text-xs font-normal">
                                            ({differenceInDays(new Date(), new Date(gauge.expectedReturnDate!))} {i18n.daysOverdue})
                                        </div>
                                    )}
                                </TableCell>
                                <TableCell>{gauge.trackingNumber ?? 'N/A'}</TableCell>
                                <TableCell>
                                {getReplacementInfo(gauge)}
                                </TableCell>
                                </TableRow>
                            )
                        })
                        ) : (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center h-24">
                            {i18n.noGaugesInService}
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
