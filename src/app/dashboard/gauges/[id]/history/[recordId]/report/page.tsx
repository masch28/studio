

'use client';

import { getCalibrationRecordById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, XCircle, Paperclip, Printer, FileText, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Gauge, CalibrationRecord } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

function ReportPrintButton() {
    const { i18n } = useI18n();
  const handlePrint = () => {
    window.print();
  };

  return (
    <Button onClick={handlePrint}>
      <Printer className="mr-2 h-4 w-4" />
      {i18n.print}
    </Button>
  );
}

export default function CalibrationRecordReportPage() {
  const params = useParams<{ id: string, recordId: string }>();
  const [data, setData] = useState<{gauge: Gauge, record: CalibrationRecord} | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        if (params.id && params.recordId) {
            const result = await getCalibrationRecordById(params.id, params.recordId)
            if (!result) {
                notFound();
            } else {
                setData(result);
            }
            setLoading(false);
        }
    }
    fetchData();
  }, [params.id, params.recordId]);

  if (loading || !data) {
    return (
         <div className="flex h-full w-full items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
         </div>
    );
  }

  const { gauge, record } = data;

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href={`/dashboard/gauges/${gauge.id}`}>
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">{i18n.back}</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Kalibrierbericht</h1>
        </div>
        <ReportPrintButton />
      </header>

      <div className="prose dark:prose-invert max-w-none bg-card p-8 rounded-lg shadow-sm">
        <header className="border-b pb-4 mb-8 not-prose">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-3xl font-bold text-primary">{gauge.name}</h2>
                    <p className="text-muted-foreground">{i18n.serialNumber}: {gauge.serialNumber}</p>
                    <p className="text-muted-foreground">{i18n.itemNumber}: {gauge.itemNumber}</p>
                </div>
                 <div className='text-right'>
                    <p className="font-semibold">Kalibrierdatensatz</p>
                    <p className="text-sm text-muted-foreground">ID: {record.id}</p>
                </div>
            </div>
        </header>

        <section className='not-prose grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6'>
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">{i18n.calibrationDate}</span>
              <span className='font-mono'>{format(new Date(record.date), 'P', { locale })}</span>
            </div>
             <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">{i18n.technician} / Firma</span>
              <span className='font-mono'>{record.technician}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="font-medium text-muted-foreground">{i18n.calibrationType}</span>
              <span className='font-mono'>{i18n[record.type.toLowerCase() as keyof typeof i18n]}</span>
            </div>
            {(record.type === 'Internal' || record.asFound !== null) && (
               <>
                 <div className="flex justify-between border-b pb-2">
                    <span className="font-medium text-muted-foreground">{i18n.asFound}</span>
                    <span className='font-mono'>{record.asFound !== null && record.asFound !== undefined ? record.asFound.toFixed(4) : 'N/A'}</span>
                 </div>
                 <div className="flex justify-between border-b pb-2">
                    <span className="font-medium text-muted-foreground">{i18n.asLeft}</span>
                    <span className='font-mono'>{record.asLeft !== null && record.asLeft !== undefined ? record.asLeft.toFixed(4) : 'N/A'}</span>
                 </div>
                 <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-medium text-muted-foreground">{i18n.outOfTolerance} (OOT)</span>
                    {record.isOOT === null || record.isOOT === undefined ? 'N/A' : record.isOOT ? (
                        <span className='flex items-center gap-2 font-mono text-destructive'>
                            <XCircle className="h-5 w-5" /> JA
                        </span>
                    ) : (
                        <span className='flex items-center gap-2 font-mono text-chart-2'>
                            <CheckCircle className="h-5 w-5" /> NEIN
                        </span>
                    )}
                 </div>
               </>
            )}

             {record.type === 'Internal' && record.calibrationMethod && (
                <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-medium text-muted-foreground flex items-center gap-2"><FileText className="h-4 w-4" /> {i18n.method}</span>
                    <span className='font-mono'>{record.calibrationMethod}</span>
                </div>
            )}
             {gauge.approvedMeasurements && (
                <div className="md:col-span-2 space-y-2 border-b pb-2">
                    <h3 className='font-medium text-muted-foreground'>Akzeptanzkriterien</h3>
                    <p className='p-2 bg-muted/50 rounded-md text-sm font-mono'>{gauge.approvedMeasurements}</p>
                </div>
            )}

            <div className="md:col-span-2 space-y-2">
                <h3 className='font-medium text-muted-foreground'>{i18n.notes}</h3>
                <p className='p-4 bg-muted/50 rounded-md text-sm'>{record.notes || 'Keine Notizen vorhanden.'}</p>
            </div>
            
             {record.type === 'External' && record.certificateUrl && (
                <div className="md:col-span-2 space-y-2">
                    <h3 className='font-medium text-muted-foreground'>{i18n.certificate}</h3>
                    <Button variant="outline" asChild>
                        <a href={record.certificateUrl} target="_blank" rel="noopener noreferrer">
                          <Paperclip className="mr-2 h-4 w-4" />
                           {i18n.viewPDF}
                        </a>
                      </Button>
                </div>
            )}
        </section>
        
        <footer className='not-prose mt-12 pt-4 border-t text-center text-xs text-muted-foreground'>
            <p>{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P p', { locale }))} von QontrolX</p>
        </footer>

      </div>
    </div>
  );
}
