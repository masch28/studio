
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllGauges, getAllGaugeTypes } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge, GaugeTypeObject } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';

function ReportPrintPageContent() {
  const searchParams = useSearchParams();
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [gaugeTypes, setGaugeTypes] = useState<GaugeTypeObject[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const globalFilter = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status')?.split(',') || [];
  const typeFilter = searchParams.get('type')?.split(',') || [];


  useEffect(() => {
    async function fetchData() {
        const [gaugeData, typeData] = await Promise.all([
          getAllGauges(),
          getAllGaugeTypes(),
        ]);
        setGauges(gaugeData);
        setGaugeTypes(typeData);
        setLoading(false);
    }
    fetchData();
  }, []);

  const filteredGauges = useMemo(() => {
    return gauges.filter(gauge => {
        const searchMatch = globalFilter ? Object.values(gauge).some(val => {
            if (val === null || val === undefined) return false;
            // Handle nested objects like 'responsible'
            if (typeof val === 'object') {
                return Object.values(val).some(nestedVal => 
                    String(nestedVal).toLowerCase().includes(globalFilter.toLowerCase())
                );
            }
            return String(val).toLowerCase().includes(globalFilter.toLowerCase());
        }) : true;

        const statusMatch = statusFilter.length > 0 ? statusFilter.includes(gauge.status) : true;
        const typeMatch = typeFilter.length > 0 ? typeFilter.includes(gauge.type) : true;

        return searchMatch && statusMatch && typeMatch;
    }).sort((a, b) => a.itemNumber.localeCompare(b.itemNumber));
  }, [gauges, globalFilter, statusFilter, typeFilter]);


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
  
  const getTranslatedTypeName = (typeName: string) => {
    const typeKey = (typeName.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n;
    return i18n[typeKey] || typeName;
  }

  const getTranslatedStatusName = (statusName: string) => {
    const statusKey = statusName.toLowerCase().replace(/\s+/g, '') as keyof typeof i18n;
    return i18n[statusKey] || statusName;
  }

  const filterDescription = [
    globalFilter && `${i18n.searchAllColumns}: "${globalFilter}"`,
    typeFilter.length > 0 && `${i18n.type}: ${typeFilter.map(getTranslatedTypeName).join(', ')}`,
    statusFilter.length > 0 && `${i18n.status}: ${statusFilter.map(getTranslatedStatusName).join(', ')}`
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
                <h1 className="text-2xl font-bold">{i18n.inventory} {i18n.createReport}</h1>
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
