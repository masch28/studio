
'use client';

import { getGaugeById, getCompanyInfo } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Printer, Home, Package, Pencil, Loader2, Building, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Gauge, CompanyInfo } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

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

type Address = {
  company: string;
  street: string;
  city: string;
  attention: string;
}

export default function DeliveryNotePage() {
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const [deliveryNoteNumber, setDeliveryNoteNumber] = useState('');
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false);
  const [returnAddress, setReturnAddress] = useState<Address>({
      company: 'Ellerhold Oldenburg GmbH',
      street: 'Langenweg 10-14',
      city: '26125 Oldenburg',
      attention: ''
  });
  const [printTimestamp, setPrintTimestamp] = useState('');

  useEffect(() => {
    // Generate a unique delivery note number once
    const now = new Date();
    const datePart = format(now, 'yyyyMMdd');
    const timePart = format(now, 'HHmmss');
    setDeliveryNoteNumber(`DN-${datePart}-${timePart}`);
    setPrintTimestamp(format(now, 'P p', { locale }));
  }, [locale]);

  useEffect(() => {
    async function fetchData() {
        if (params.id) {
            try {
                const [gaugeResult, companyInfoResult] = await Promise.all([
                    getGaugeById(params.id),
                    getCompanyInfo()
                ]);

                if (!gaugeResult) {
                    notFound();
                } else {
                    setGauge(gaugeResult);
                    setCompanyInfo(companyInfoResult);
                    if (companyInfoResult) {
                        setReturnAddress({
                            company: companyInfoResult.name,
                            street: companyInfoResult.address,
                            city: companyInfoResult.city,
                            attention: gaugeResult.responsible?.name || ''
                        });
                    }
                }
            } catch (err) {
                notFound();
            } finally {
                setLoading(false)
            }
        }
    }
    fetchData();
  }, [params.id]);

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setReturnAddress(prev => ({...prev, [name]: value}));
  }

  if (loading) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }
  
  if (!gauge || !gauge.serviceProvider) {
      return notFound();
  }
  
  const serviceProvider = gauge.serviceProvider;

  return (
    <>
      <style jsx global>{`
        @media screen {
          .din-5008-page-container {
             background-color: hsl(var(--muted));
             padding: 2rem;
          }
          .din-5008-page {
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
            border: 1px solid hsl(var(--border));
          }
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            background: #fff;
          }
          .din-5008-page-container {
            padding: 0;
            background-color: transparent;
          }
          .din-5008-page {
             width: 210mm;
             height: 297mm;
             margin: 0;
             box-shadow: none;
             border: none;
          }
          .din-5008-content {
             padding: 10mm 15mm 5mm 15mm;
          }
          .print-text-black {
            color: black !important;
            --tw-prose-body: black;
            --tw-prose-headings: black;
            --tw-prose-lead: black;
            --tw-prose-links: black;
            --tw-prose-bold: black;
            --tw-prose-counters: black;
            --tw-prose-bullets: black;
            --tw-prose-hr: #e5e7eb;
            --tw-prose-quotes: black;
            --tw-prose-quote-borders: #e5e7eb;
            --tw-prose-captions: #6b7280;
            --tw-prose-code: black;
            --tw-prose-pre-code: #e5e7eb;
            --tw-prose-pre-bg: #f3f4f6;
            --tw-prose-th-borders: #d1d5db;
            --tw-prose-td-borders: #e5e7eb;
          }
           .print-border-black {
            border-color: black !important;
          }
           .prose {
             font-size: 10pt;
          }
        }
      `}</style>
      <div className="din-5008-page-container">
        <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
              <Link href={`/dashboard/gauges/${gauge.id}`}>
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">{i18n.back}</span>
              </Link>
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">Service-Lieferschein</h1>
          </div>
          <ReportPrintButton />
        </header>

         <div className="din-5008-page prose dark:prose-invert max-w-none bg-card w-[210mm] h-[297mm] mx-auto">
           <div className="din-5008-content flex flex-col h-full">

              {/* Header / Logo Section */}
              <header className="flex justify-end items-start not-prose mb-8">
                {companyInfo?.logoUrl && (
                    <div className="relative h-16 w-48">
                        <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                    </div>
                )}
              </header>

              {/* Address & Info Block Section */}
               <section className="grid grid-cols-2 gap-x-8 not-prose">
                  <div className="space-y-4">
                      {/* Return Address Block */}
                        <div className="relative group">
                            <p className="text-xs text-muted-foreground print-text-black">Rücksendeadresse:</p>
                             <div className="text-sm leading-snug">
                                <p>{returnAddress.company}</p>
                                {returnAddress.attention && <p>z.H. {returnAddress.attention}</p>}
                                <p>{returnAddress.street}</p>
                                <p>{returnAddress.city}</p>
                             </div>
                            <Button variant="outline" size="icon" className="absolute top-0 right-0 h-6 w-6 print:hidden opacity-0 group-hover:opacity-100" onClick={() => setIsAddressDialogOpen(true)}>
                                <Pencil className="h-3 w-3" />
                            </Button>
                        </div>
                        <Separator />
                      {/* Recipient Address Block */}
                      <div>
                          <p className="text-xs text-muted-foreground print-text-black">Empfänger:</p>
                          <div className="text-sm leading-snug mt-1">
                              <p>{serviceProvider!.name}</p>
                              {serviceProvider!.contactPerson && <p>z.H. {serviceProvider!.contactPerson}</p>}
                              <p>{serviceProvider!.address}</p>
                              <p>{serviceProvider!.zip} {serviceProvider!.city}</p>
                          </div>
                      </div>
                  </div>

                  {/* Info Block */}
                  <div className="text-xs space-y-0.5">
                        <div className="flex justify-between gap-1">
                            <span className='font-medium text-muted-foreground print-text-black'>Datum:</span> 
                            <span className='font-medium print-text-black'>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'dd.MM.yyyy', { locale }) : ''}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                            <span className='font-medium text-muted-foreground print-text-black'>Lieferschein-Nr.:</span>
                            <span className="font-semibold print-text-black">{deliveryNoteNumber}</span>
                        </div>
                        {gauge.responsible && 
                         <div className="flex justify-between gap-1">
                            <span className='font-medium text-muted-foreground print-text-black'>Ansprechpartner:</span>
                            <span className='font-medium print-text-black'>{gauge.responsible.name}</span>
                        </div>
                        }
                       {gauge.responsible?.email && 
                        <div className="flex justify-between gap-1">
                           <span className='font-medium text-muted-foreground print-text-black'>Email:</span>
                           <span className='font-medium print-text-black'>{gauge.responsible.email}</span>
                        </div>
                       }
                  </div>
              </section>
              
              <main className='flex-grow mt-12'>
                  {/* Subject */}
                  <h2 className="text-lg font-bold mb-6 not-prose">Service-Lieferschein für Prüfmittel</h2>

                  {/* Main Content Table */}
                  <section className='not-prose mt-6 text-sm'>
                      <div className="border-t border-b print-border-black py-2">
                          <div className="grid grid-cols-[1fr_2fr_2fr_2fr] font-bold">
                              <span>Pos.</span>
                              <span>Bezeichnung</span>
                              <span>Hersteller</span>
                              <span>Serien- / Inventar-Nr.</span>
                          </div>
                      </div>
                       <div className="border-b print-border-black py-4">
                          <div className="grid grid-cols-[1fr_2fr_2fr_2fr]">
                              <span>1</span>
                              <div>
                                  <p className="font-semibold">{gauge.name}</p>
                                  <p className="text-xs print-text-black text-muted-foreground">{gauge.type}</p>
                              </div>
                              <span>{gauge.supplier}</span>
                              <div>
                                  <p>S/N: {gauge.serialNumber || 'N/A'}</p>
                                  <p>P-Nr: {gauge.itemNumber}</p>
                              </div>
                          </div>
                      </div>
                  </section>
                  
                  {/* Notes Section */}
                  <section className='not-prose mt-6 text-sm'>
                      <h3 className="font-semibold mb-2">Anmerkungen / Service-Anweisungen</h3>
                      <p className="p-4 border rounded-md min-h-[80px] print-border-black">
                          {gauge.serviceNotes || 'Bitte führen Sie eine Standard-Kalibrierung gemäß Herstellervorgaben durch.'}
                      </p>
                      {gauge.trackingNumber && (
                          <p className="mt-4">Paket-Trackingnummer ({gauge.preferredCarrier?.name || 'Spediteur'}): <span className="font-semibold">{gauge.trackingNumber}</span></p>
                      )}
                  </section>
              </main>

              {/* Footer */}
              <footer className='not-prose mt-auto pt-2 border-t print-border-black'>
                   <div className="grid grid-cols-4 gap-x-4 text-[6pt] text-gray-600 print-text-black">
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea1}</div>
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea2}</div>
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea3}</div>
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea4}</div>
                   </div>
              </footer>
           </div>
        </div>
      </div>
      <Dialog open={isAddressDialogOpen} onOpenChange={setIsAddressDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Rücksendeadresse bearbeiten</DialogTitle>
                <DialogDescription>
                    Ändern Sie die Rücksendeadresse für diesen Lieferschein.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="company">Firma</Label>
                    <Input id="company" name="company" value={returnAddress.company} onChange={handleAddressChange} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="street">{i18n.streetAddress}</Label>
                    <Input id="street" name="street" value={returnAddress.street} onChange={handleAddressChange} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="city">Stadt & PLZ</Label>
                    <Input id="city" name="city" value={returnAddress.city} onChange={handleAddressChange} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="attention">z.H.</Label>
                    <Input id="attention" name="attention" value={returnAddress.attention} onChange={handleAddressChange} />
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button>{i18n.close}</Button>
                </DialogClose>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
