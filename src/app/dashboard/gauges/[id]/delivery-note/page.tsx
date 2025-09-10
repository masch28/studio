
'use client';

import { getGaugeById } from '@/lib/data';
import { notFound, useParams } from 'next/navigation';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Printer, Building, Home, Package, Calendar, User, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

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

export default function DeliveryNotePage() {
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    if (params.id) {
      getGaugeById(params.id)
        .then(result => {
          if (!result || !result.calibratingCorporation) {
            notFound();
          } else {
            setGauge(result);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  if (loading) {
    return <div className="p-8">Loading delivery note...</div>;
  }
  
  if (!gauge) {
      return notFound();
  }
  
  const serviceProvider = gauge.calibratingCorporation;

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href={`/dashboard/gauges/${gauge.id}`}>
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Gauge</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Service Delivery Note</h1>
        </div>
        <ReportPrintButton />
      </header>

      <div className="prose dark:prose-invert max-w-none bg-card p-8 rounded-lg shadow-sm">
        <header className="border-b pb-4 mb-8 not-prose">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-3xl font-bold text-primary">Service Delivery Note</h2>
                    <p className="text-muted-foreground">Date: {format(new Date(), 'PPP', { locale })}</p>
                </div>
                 <div className='text-right'>
                    <p className="font-semibold">GaugeWise Inc.</p>
                    <p className="text-sm text-muted-foreground">123 Industrial Way, Suite 456</p>
                    <p className="text-sm text-muted-foreground">Factory Town, ST 78901</p>
                </div>
            </div>
        </header>

        <section className='not-prose grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8'>
            <div className="space-y-2">
                <h3 className="font-semibold text-lg flex items-center gap-2"><Building className="h-5 w-5 text-primary"/> Service Provider</h3>
                <div className='p-4 bg-muted/50 rounded-md'>
                    <p className="font-bold">{serviceProvider!.name}</p>
                    <p>{serviceProvider!.address}</p>
                    <p>{serviceProvider!.city}, {serviceProvider!.state} {serviceProvider!.zip}</p>
                    <p className='mt-2'>Attn: {serviceProvider!.contactPerson}</p>
                </div>
            </div>
             <div className="space-y-2">
                <h3 className="font-semibold text-lg flex items-center gap-2"><Home className="h-5 w-5 text-primary"/> Return Address</h3>
                 <div className='p-4 bg-muted/50 rounded-md'>
                    <p className="font-bold">GaugeWise Inc.</p>
                    <p>123 Industrial Way, Suite 456</p>
                    <p>Factory Town, ST 78901</p>
                    <p className='mt-2'>Attn: {gauge.responsible.name}</p>
                </div>
            </div>
        </section>
        
        <section className='not-prose mt-8'>
             <h3 className="font-semibold text-lg flex items-center gap-2 mb-2"><Package className="h-5 w-5 text-primary"/> Item for Service</h3>
             <div className="border rounded-lg">
                <div className="grid grid-cols-2 p-4 gap-4">
                     <div className="border-r pr-4">
                        <p className="text-sm text-muted-foreground">Gauge Name</p>
                        <p className="font-mono font-semibold">{gauge.name}</p>
                    </div>
                     <div>
                        <p className="text-sm text-muted-foreground">Item Number</p>
                        <p className="font-mono font-semibold">{gauge.itemNumber}</p>
                    </div>
                     <div className="border-r pr-4 pt-4 border-t">
                        <p className="text-sm text-muted-foreground">Serial Number</p>
                        <p className="font-mono font-semibold">{gauge.serialNumber}</p>
                    </div>
                     <div className="pt-4 border-t">
                        <p className="text-sm text-muted-foreground">Supplier</p>
                        <p className="font-mono font-semibold">{gauge.supplier}</p>
                    </div>
                </div>
             </div>
        </section>
        
        <section className='not-prose mt-8'>
            <h3 className="font-semibold text-lg flex items-center gap-2 mb-2"><FileText className="h-5 w-5 text-primary"/> Service Details</h3>
             <div className="border rounded-lg p-4 space-y-3">
                 <div className="flex justify-between">
                    <span className="font-medium text-muted-foreground">Service Type</span>
                    <span className='font-mono'>Calibration / Repair</span>
                </div>
                 <div className="flex justify-between">
                    <span className="font-medium text-muted-foreground">Date Sent</span>
                    <span className='font-mono'>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'PPP', { locale }) : format(new Date(), 'PPP', { locale })}</span>
                </div>
                {gauge.expectedReturnDate && (
                    <div className="flex justify-between">
                        <span className="font-medium text-muted-foreground">Expected Return Date</span>
                        <span className='font-mono'>{format(new Date(gauge.expectedReturnDate), 'PPP', { locale })}</span>
                    </div>
                )}
                {gauge.serviceNotes && (
                     <div className="space-y-1 pt-2 border-t">
                        <h3 className='font-medium text-muted-foreground'>Notes / Instructions</h3>
                        <p className='p-2 bg-muted/50 rounded-md text-sm'>{gauge.serviceNotes}</p>
                    </div>
                )}
             </div>
        </section>

        <footer className='not-prose mt-12 pt-4 border-t text-center text-xs text-muted-foreground'>
            <p>Please return the serviced item with a calibration certificate to the address listed above. Thank you.</p>
            <p>Generated on {format(new Date(), 'PPP p', { locale })} by GaugeWise</p>
        </footer>

      </div>
    </div>
  );
}

    
