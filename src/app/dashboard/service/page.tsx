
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
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export default function ServicePage() {
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
        const data = await getAllGauges();
        const serviceGauges = data.filter(g => g.status === 'In Service');
        setGauges(serviceGauges);
        setLoading(false);
    }
    fetchData();
  }, []);
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/gauges/${id}`);
  };

  const getReplacementInfo = (gauge: Gauge) => {
    if (gauge.replacementGaugeId === 'provider-replacement') {
        return "Provided by service provider";
    }
    if (gauge.replacementGauge) {
        return (
             <div>
                <div className="font-medium">{gauge.replacementGauge.name}</div>
                <div className="text-sm text-muted-foreground">{gauge.replacementGauge.itemNumber}</div>
            </div>
        )
    }
    return 'None';
  }
  
  const handlePrint = () => {
    window.print();
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col print:bg-white">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6 print:hidden">
        <div className="flex items-center gap-3">
            <Wrench className='h-6 w-6' />
            <h1 className="text-xl font-semibold">Gauges Out for Service</h1>
        </div>
        <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print List
        </Button>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6 print:p-0">
         <div className="hidden print:block mb-8">
            <h1 className="text-2xl font-bold">Gauges Out for Service</h1>
            <p className="text-muted-foreground">Report generated on {format(new Date(), 'PPP', { locale })}. Found {gauges.length} items.</p>
        </div>
         <Card className="print:shadow-none print:border-none">
            <CardHeader className="print:hidden">
                <CardTitle>Service Overview</CardTitle>
                <CardDescription>This table shows all gauges that are currently out for external service or calibration.</CardDescription>
            </CardHeader>
            <CardContent className="print:p-0">
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Gauge</TableHead>
                    <TableHead>Service Provider</TableHead>
                    <TableHead>Sent Date</TableHead>
                    <TableHead>Expected Return</TableHead>
                    <TableHead>Replacement Gauge</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {gauges.length > 0 ? (
                    gauges.map((gauge) => {
                        const isReturnDateOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < new Date() && !isToday(new Date(gauge.expectedReturnDate));
                        return (
                            <TableRow 
                                key={gauge.id}
                                onClick={() => handleRowClick(gauge.id)}
                                className={cn(
                                    "cursor-pointer hover:bg-accent/50 print:cursor-default",
                                    isReturnDateOverdue && "bg-destructive/10 hover:bg-destructive/20 text-destructive print:bg-transparent print:text-black"
                                    )}
                            >
                            <TableCell>
                                <div className="font-medium">{gauge.name}</div>
                                <div className="text-sm text-muted-foreground print:text-black">{gauge.itemNumber}</div>
                            </TableCell>
                            <TableCell>{gauge.serviceProvider?.name ?? 'N/A'}</TableCell>
                            <TableCell>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'PPP', { locale }) : 'N/A'}</TableCell>
                            <TableCell className={cn(isReturnDateOverdue && "font-bold")}>
                                {gauge.expectedReturnDate ? format(new Date(gauge.expectedReturnDate), 'PPP', { locale }) : 'N/A'}
                                {isReturnDateOverdue && (
                                    <div className="text-xs font-normal">
                                        ({differenceInDays(new Date(), new Date(gauge.expectedReturnDate!))} days overdue)
                                    </div>
                                )}
                            </TableCell>
                            <TableCell>
                            {getReplacementInfo(gauge)}
                            </TableCell>
                            </TableRow>
                        )
                    })
                    ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">
                        No gauges are currently out for service.
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
                </Table>
            </CardContent>
         </Card>
      </main>
    </div>
  );
}
