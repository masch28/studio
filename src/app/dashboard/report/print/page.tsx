
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllGauges, getAllGaugeTypes, getAllPeople } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge, GaugeTypeObject, Person } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';

function ReportPrintPageContent() {
  const searchParams = useSearchParams();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [allPeople, setAllPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const locationFilter = searchParams.get('location');
  const responsibleFilter = searchParams.get('responsible');
  const statusFilter = searchParams.get('status');

  useEffect(() => {
    async function fetchData() {
        const [gaugeData, peopleData] = await Promise.all([
          getAllGauges(),
          getAllPeople(),
        ]);
        setGauges(gaugeData);
        setAllPeople(peopleData);
        setLoading(false);
    }
    fetchData();
  }, []);

  const filteredGauges = useMemo(() => {
    return gauges.filter(gauge => {
        const locationMatch = !locationFilter || locationFilter === 'all' || gauge.location === locationFilter;
        const responsibleMatch = !responsibleFilter || responsibleFilter === 'all' || gauge.responsible.id === responsibleFilter;
        const statusMatch = !statusFilter || statusFilter === 'all' || gauge.status === statusFilter;
        return locationMatch && responsibleMatch && statusMatch;
    }).sort((a, b) => a.itemNumber.localeCompare(b.itemNumber));
  }, [gauges, locationFilter, responsibleFilter, statusFilter]);


  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4 text-lg">{i18n.loadingPrintView}...</span>
      </div>
    );
  }
  
  const getTranslatedStatusName = (statusName: string) => {
    const statusKey = statusName.toLowerCase().replace(/\s+/g, '') as keyof typeof i18n;
    return i18n[statusKey] || statusName;
  }
  
  const getResponsibleName = (id: string) => {
      return allPeople.find(p => p.id === id)?.name || id;
  }

  const filterDescription = [
    locationFilter && locationFilter !== 'all' && `${i18n.location}: "${locationFilter}"`,
    responsibleFilter && responsibleFilter !== 'all' && `${i18n.responsible}: "${getResponsibleName(responsibleFilter)}"`,
    statusFilter && statusFilter !== 'all' && `${i18n.status}: "${getTranslatedStatusName(statusFilter)}"`
  ].filter(Boolean).join(' | ');

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.inventory}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.fullInventoryReport}</h1>
                <p className="text-muted-foreground">{i18n.showingGauges.replace('{filteredCount}', String(filteredGauges.length)).replace('{totalCount}', String(gauges.length))} {i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))}</p>
                {filterDescription && <p className="text-sm text-muted-foreground"><b>Filter:</b> {filterDescription}</p>}
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>{i18n.itemNumber}</TableHead>
                            <TableHead>{i18n.name}</TableHead>
                            <TableHead>{i18n.location}</TableHead>
                            <TableHead>{i18n.responsible}</TableHead>
                            <TableHead>{i18n.status}</TableHead>
                            <TableHead>{i18n.nextCalibration}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredGauges.length > 0 ? (
                            filteredGauges.map((gauge) => (
                                <TableRow key={gauge.id}>
                                <TableCell>{gauge.itemNumber}</TableCell>
                                <TableCell>{gauge.name}</TableCell>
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
                                    {i18n.noGaugesMatchFilters}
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
