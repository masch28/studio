'use client';

import { getGaugeById, getCompanyInfo } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, XCircle, Bell, BellOff, Building, PlusCircle, Paperclip, Printer, Ban, QrCode, Wrench, AlertTriangle, FileText, ChevronRight, Calendar, Banknote, Loader2, Pencil, ClipboardCheck, Ship } from 'lucide-react';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge, FrequencyOption, CompanyInfo } from '@/lib/types';
import { FREQUENCY_OPTIONS } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useEffect, useState, useCallback } from 'react';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

function ReportPrintButton() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Button onClick={handlePrint}>
      <Printer className="mr-2 h-4 w-4" />
      Print
    </Button>
  );
}

export default function GaugeReportPage() {
  const { i18n, language } = useI18n();
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const locale = language === 'de' ? de : enUS;

   useEffect(() => {
    async function fetchData() {
        setLoading(true);
        try {
            const [gaugeData, companyInfoData] = await Promise.all([
                getGaugeById(params.id),
                getCompanyInfo()
            ]);
            if (!gaugeData) {
                notFound();
            }
            setGauge(gaugeData);
            setCompanyInfo(companyInfoData);
        } catch (e) {
            notFound();
        } finally {
            setLoading(false);
        }
    }
    fetchData();
  }, [params.id]);


  if (loading || !gauge) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }
  
  const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency as FrequencyOption];
  const gaugeTypeKey = (gauge.type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n;
  const translatedType = i18n[gaugeTypeKey] || gauge.type;
  const frequencyKey = gauge.calibrationFrequency.toLowerCase().replace('-', '') as keyof typeof i18n;
  const translatedFrequency = i18n[frequencyKey] || gauge.calibrationFrequency;
  
  const imageUrl = gauge.imageUrl || companyInfo?.defaultGaugeImageUrl || "https://picsum.photos/600/400";


  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
          }
        }
      `}</style>
      <div className={cn("bg-background p-4 md:p-8 print:p-0")}>
       <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href={`/dashboard/gauges/${gauge.id}`}>
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Gauge</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Gauge Report: {gauge.name}</h1>
        </div>
        <ReportPrintButton />
      </header>

       <div className="prose dark:prose-invert max-w-none bg-card p-8 rounded-lg shadow-sm print:shadow-none print:p-0">
             <header className="border-b pb-4 mb-8 not-prose print:pb-2 print:mb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-muted-foreground print:text-xs font-semibold uppercase">Prüfmittel-Stammblatt</p>
                        <h2 className="text-3xl font-bold text-primary print:text-xl mt-1">{gauge.name}</h2>
                        <p className="text-muted-foreground print:text-xs">Serial Number: {gauge.serialNumber}</p>
                        <p className="text-muted-foreground print:text-xs">Item Number: {gauge.itemNumber}</p>
                    </div>
                    <div className="text-right">
                        <GaugeStatusBadge status={gauge.status} />
                         {companyInfo?.logoUrl && (
                            <div className="relative h-16 w-32 mt-4">
                                <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                            </div>
                        )}
                    </div>
                </div>
            </header>

             <main className="not-prose space-y-6 print:space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-6 print:grid-cols-[1fr_2fr] print:gap-x-8">
                    <div className="space-y-4">
                         <div className="aspect-video relative print:w-32 print:h-24">
                            <Image 
                                src={imageUrl}
                                alt={gauge.name} 
                                fill
                                className="rounded-md object-contain border"
                                data-ai-hint="gauge instrument"
                            />
                        </div>
                    </div>
                    <div className="space-y-4 print:space-y-2">
                        <div className='space-y-1 print:space-y-0.5'>
                            <h3 className="font-semibold text-lg border-b pb-1 print:text-base print:pb-0.5">General Details</h3>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.supplier}</span><span>{gauge.supplier}</span></div>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.type}</span><span>{translatedType}</span></div>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.location}</span><span>{gauge.location}</span></div>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.responsible}</span><span>{gauge.responsible?.name || 'N/A'}</span></div>
                            {gauge.purchaseDate && <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">Purchase Date</span><span>{format(new Date(gauge.purchaseDate), 'P', { locale })}</span></div>}
                            {gauge.acquisitionCost && <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">Acquisition Cost</span><span>{new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(gauge.acquisitionCost)}</span></div>}
                        </div>
                        <div className='space-y-1 print:space-y-0.5'>
                            <h3 className="font-semibold text-lg border-b pb-1 print:text-base print:pb-0.5">Calibration Details</h3>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.lastCalibration}</span><span>{format(new Date(gauge.lastCalibrationDate), 'P', { locale })}</span></div>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.nextCalibration}</span><span>{format(new Date(gauge.nextCalibrationDate), 'P', { locale })}</span></div>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.calibrationFrequency}</span><span>{translatedFrequency} ({frequencyInDays} {i18n.days})</span></div>
                            <div className="flex justify-between text-sm print:text-xs"><span className="text-muted-foreground">{i18n.calibrationType}</span><span>{i18n[gauge.calibrationType.toLowerCase() as keyof typeof i18n]}</span></div>
                            {gauge.calibrationType === 'External' && gauge.calibratingCorporation && (
                                <div className="flex justify-between items-start text-sm print:text-xs"><span className="text-muted-foreground flex items-center gap-2"><Building className="h-4 w-4 print:h-3 print:w-3" /> {i18n.serviceProvider}</span><span className="text-right">{gauge.calibratingCorporation.name}</span></div>
                            )}
                            {gauge.calibrationMethod && (
                                <div className="flex justify-between items-start text-sm print:text-xs"><span className="text-muted-foreground flex items-center gap-2"><FileText className="h-4 w-4 print:h-3 print:w-3" /> Method</span><span className="text-right">{gauge.calibrationMethod}</span></div>
                            )}
                            {gauge.approvedMeasurements && (
                                <div className="space-y-1 text-sm print:text-xs"><h4 className='font-medium text-muted-foreground'>Acceptance Criteria</h4><p className='p-2 bg-muted/50 rounded-md text-xs font-mono print:p-1'>{gauge.approvedMeasurements}</p></div>
                            )}
                            {gauge.transportRegulations && (
                                <div className="space-y-1 text-sm print:text-xs"><h4 className='font-medium text-muted-foreground'>Transport Regulations</h4><p className='p-2 bg-muted/50 rounded-md text-xs font-mono print:p-1'>{gauge.transportRegulations}</p></div>
                            )}
                        </div>
                    </div>
                </div>

                <div>
                    <h3 className="font-semibold text-lg border-b pb-1 mb-2 print:text-base print:pb-0.5 print:mb-1">Calibration History</h3>
                    <Table className="print:text-xs">
                        <TableHeader>
                        <TableRow>
                            <TableHead className="print:p-1">{i18n.date}</TableHead>
                            <TableHead className="print:p-1">{i18n.technician}</TableHead>
                            <TableHead className="text-right print:p-1">{i18n.asFound}</TableHead>
                            <TableHead className="text-right print:p-1">{i18n.asLeft}</TableHead>
                            <TableHead className="text-center print:p-1">{i18n.oot}</TableHead>
                            <TableHead className="print:p-1">{i18n.certificate}</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {gauge.calibrationHistory.map((record) => (
                            <TableRow key={record.id}>
                                <TableCell className="print:p-1">{format(new Date(record.date), 'P', { locale })}</TableCell>
                                <TableCell className="print:p-1">{record.technician}</TableCell>
                                <TableCell className="text-right print:p-1">{record.asFound?.toFixed(4) ?? 'N/A'}</TableCell>
                                <TableCell className="text-right print:p-1">{record.asLeft?.toFixed(4) ?? 'N/A'}</TableCell>
                                <TableCell className="text-center print:p-1">
                                    {record.isOOT === null ? 'N/A' : record.isOOT ? (
                                        <XCircle className="h-5 w-5 text-destructive inline-block print:h-4 print:w-4" />
                                    ) : (
                                        <CheckCircle className="h-5 w-5 text-chart-2 inline-block print:h-4 print:w-4" />
                                    )}
                                </TableCell>
                                <TableCell className="print:p-1">
                                    {record.certificateUrl ? (
                                        <Button variant="link" size="sm" asChild className="p-0 h-auto">
                                            <a href={record.certificateUrl} target="_blank" rel="noopener noreferrer">
                                            <Paperclip className="mr-1 h-3 w-3" />
                                            {i18n.viewPDF}
                                            </a>
                                        </Button>
                                    ) : (
                                    <span className="text-muted-foreground text-xs">{i18n.none}</span>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                        {gauge.calibrationHistory.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center h-24 text-muted-foreground print:h-12">
                                    No calibration history recorded.
                                </TableCell>
                            </TableRow>
                        )}
                        </TableBody>
                    </Table>
                </div>
             </main>
             <footer className='not-prose mt-12 pt-4 border-t text-center text-xs text-muted-foreground print:mt-4 print:pt-2'>
                <p>Report generated on {format(new Date(), 'P p', { locale })} by QontrolX</p>
             </footer>
       </div>
    </div>
    </>
  );
}
