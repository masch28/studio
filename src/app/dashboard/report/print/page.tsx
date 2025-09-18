
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllGauges } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';

function ReportPrintPageContent() {
  const searchParams = useSearchParams();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const selectedLocation = searchParams.get('location') || 'all';
  const selectedResponsible = searchParams.get('responsible') || 'all';
  const selectedStatus = searchParams.get('status') || 'all';


  useEffect(() => {
    async function fetchData() {
        const gaugeData = await getAllGauges();
        gaugeData.sort((a, b) => a.itemNumber.localeCompare(b.itemNumber));
        setGauges(gaugeData);
        setLoading(false);
    }
    fetchData();
  }, []);

  const filteredGauges = useMemo(() => {
    return gauges.filter(gauge => {
        const locationMatch = selectedLocation === 'all' || gauge.location === selectedLocation;
        const responsibleMatch = selectedResponsible === 'all' || gauge.responsible.id === selectedResponsible;
        const statusMatch = selectedStatus === 'all' || gauge.status === selectedStatus;
        return locationMatch && responsibleMatch && statusMatch;
    });
  }, [gauges, selectedLocation, selectedResponsible, selectedStatus]);


  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4 text-lg">Loading Print View...</span>
      </div>
    );
  }
  
  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">Print Preview: Inventory Report</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print List
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">Inventory Report</h1>
                <p className="text-muted-foreground">{i18n.showingGauges.replace('{filteredCount}', String(filteredGauges.length)).replace('{totalCount}', String(gauges.length))} {i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Item Number</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Responsible</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Next Calibration</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredGauges.length > 0 ? (
                            filteredGauges.map((gauge) => (
                                <TableRow key={gauge.id}>
                                <TableCell>{gauge.name}</TableCell>
                                <TableCell>{gauge.itemNumber}</TableCell>
                                <TableCell>{gauge.location}</TableCell>
                                <TableCell>{gauge.responsible.name}</TableCell>
                                <TableCell>
                                    <GaugeStatusBadge status={gauge.status} />
                                </TableCell>
                                <TableCell>{format(new Date(gauge.nextCalibrationDate), 'P', { locale })}</TableCell>
                                </TableRow>
                            ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center h-24">
                                    No gauges match the selected filters.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
  )
}


export default function ReportPrintPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <ReportPrintPageContent />
        </Suspense>
    )
}
