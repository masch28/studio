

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

function ReturnAddressDialog({ open, onOpenChange, address, onSave }: { open: boolean, onOpenChange: (open: boolean) => void, address: any, onSave: (newAddress: any) => void }) {
    const { i18n } = useI18n();
    const [currentAddress, setCurrentAddress] = useState(address);

    useEffect(() => {
        setCurrentAddress(address);
    }, [address, open]);

    const handleSave = () => {
        onSave(currentAddress);
        onOpenChange(false);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Rücksendeadresse bearbeiten</DialogTitle>
                    <DialogDescription>
                        Passen Sie die Rücksendeadresse für diesen Lieferschein an.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="companyName">Firma</Label>
                        <Input id="companyName" value={currentAddress.companyName} onChange={(e) => setCurrentAddress({...currentAddress, companyName: e.target.value})} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="contactPerson">z.H.</Label>
                        <Input id="contactPerson" value={currentAddress.contactPerson} onChange={(e) => setCurrentAddress({...currentAddress, contactPerson: e.target.value})} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="address">Straße</Label>
                        <Input id="address" value={currentAddress.address} onChange={(e) => setCurrentAddress({...currentAddress, address: e.target.value})} />
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="city">Stadt</Label>
                        <Input id="city" value={currentAddress.city} onChange={(e) => setCurrentAddress({...currentAddress, city: e.target.value})} />
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{i18n.cancel}</Button>
                    </DialogClose>
                    <Button onClick={handleSave}>{i18n.save}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function DeliveryNotePage() {
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const [deliveryNoteNumber, setDeliveryNoteNumber] = useState('');
  const [printTimestamp, setPrintTimestamp] = useState('');
  
  const [returnAddress, setReturnAddress] = useState({
      companyName: '',
      contactPerson: '',
      address: '',
      city: '',
  });
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false);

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
                    setReturnAddress({
                        companyName: companyInfoResult?.name || '',
                        contactPerson: gaugeResult.responsible?.name || '',
                        address: companyInfoResult?.address || '',
                        city: companyInfoResult?.city || '',
                    });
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


  if (loading) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-muted">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span>Lade Lieferschein...</span>
            </div>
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
          body {
             background-color: hsl(var(--muted));
          }
          .din-5008-page-container {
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
             display: flex;
             flex-direction: column;
          }
          .din-5008-content {
             padding: 10mm 15mm 5mm 15mm;
             flex-grow: 1;
             margin-top: 1.5cm;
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
           .main-content-print h2 {
             font-size: 11pt;
             font-weight: 700;
             margin-bottom: 1.5rem;
           }
           .main-content-print h4 {
             font-size: 8pt;
             font-weight: 600;
           }
            .main-content-print, .main-content-print span, .main-content-print p, .main-content-print div, .main-content-print address {
             font-size: 9pt;
           }
           .footer-print-text {
            font-size: 6pt !important;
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
           <div className="flex flex-col h-full">

              {/* Header / Logo Section */}
              <header className="flex justify-end items-start not-prose p-[10mm_15mm_0_15mm]">
                {companyInfo?.logoUrl && (
                    <div className="relative h-16 w-48">
                        <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                    </div>
                )}
              </header>
              <div className="din-5008-content">
              {/* Address & Info Block Section */}
               <section className="grid grid-cols-[1.5fr_minmax(0,1cm)_1fr] not-prose">
                  {/* Recipient Address Block */}
                  <div>
                      <p className="text-[6pt] text-muted-foreground print:text-[6pt] print-text-black">{companyInfo?.name}, {companyInfo?.address}, {companyInfo?.city}</p>
                      <div className="text-sm leading-snug mt-4">
                          <p>{serviceProvider!.name}</p>
                          {serviceProvider!.contactPerson && <p>z.H. {serviceProvider!.contactPerson}</p>}
                          <p>{serviceProvider!.address}</p>
                          <p>{serviceProvider!.zip} {serviceProvider!.city}</p>
                      </div>
                  </div>

                  <div className="w-[1cm]"></div>

                  {/* Info Block */}
                  <div className="text-xs flex flex-col gap-0.5">
                        <div className="flex justify-between gap-2">
                            <span className='font-medium text-muted-foreground print-text-black'>Datum:</span> 
                            <span className='font-medium print-text-black'>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'dd.MM.yyyy', { locale }) : ''}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span className='font-medium text-muted-foreground print-text-black'>Lieferschein-Nr.:</span>
                            <span className="font-semibold print-text-black">{deliveryNoteNumber}</span>
                        </div>
                        {gauge.responsible && 
                         <div className="flex justify-between gap-2">
                            <span className='font-medium text-muted-foreground print-text-black'>Ansprechpartner:</span>
                            <span className='font-medium print-text-black'>{gauge.responsible.name}</span>
                        </div>
                        }
                        {gauge.responsible?.phone && 
                         <div className="flex justify-between gap-2">
                            <span className='font-medium text-muted-foreground print-text-black'>Telefon:</span>
                            <span className='font-medium print-text-black'>{gauge.responsible.phone}</span>
                        </div>
                        }
                       {gauge.responsible?.email && 
                        <div className="flex justify-between gap-2">
                           <span className='font-medium text-muted-foreground print-text-black'>Email:</span>
                           <span className='font-medium print-text-black'>{gauge.responsible.email}</span>
                        </div>
                       }
                  </div>
              </section>
              
              <main className='flex-grow mt-12 main-content-print'>
                  {/* Subject */}
                  <h2 className="text-base font-bold mb-6 not-prose">Service-Lieferschein für Prüfmittel</h2>

                  {/* Main Content Table */}
                  <section className='not-prose mt-6'>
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
                  <section className='not-prose mt-6'>
                      <h4 className="font-semibold mb-2 text-sm">Anmerkungen / Service-Anweisungen</h4>
                       <div className="p-4 border rounded-md min-h-[120px] print-border-black flex flex-col gap-4">
                          <p className='pb-2 mb-2 border-b'>{gauge.serviceNotes || 'Bitte führen Sie eine Standard-Kalibrierung gemäß Herstellervorgaben durch.'}</p>
                          <div className="flex-grow">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="flex justify-between items-start">
                                        <p className="font-semibold">Rücksendeadresse:</p>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 print:hidden -mr-2 -mt-1" onClick={() => setIsAddressDialogOpen(true)}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <address className="not-italic text-xs">
                                    {returnAddress.companyName}<br />
                                    {returnAddress.contactPerson && `z.H. ${returnAddress.contactPerson}`}<br />
                                    {returnAddress.address}<br />
                                    {returnAddress.city}
                                    </address>
                                </div>
                                <div>
                                    {gauge.expectedReturnDate && (
                                        <div className='text-right'>
                                            <p className="font-semibold">{i18n.expectedReturn}:</p>
                                            <p className='text-xs'>{format(new Date(gauge.expectedReturnDate), 'P', { locale })}</p>
                                        </div>
                                    )}
                                     <div className='text-right mt-4 hidden print:block'>
                                        <p className="font-semibold">Datum:</p>
                                        <p className='text-xs'>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'P', { locale }) : ''}</p>
                                    </div>
                                </div>
                            </div>
                          </div>
                      </div>
                      {gauge.trackingNumber && (
                          <p className="mt-4">Paket-Trackingnummer ({gauge.preferredCarrier?.name || 'Spediteur'}): <span className="font-semibold">{gauge.trackingNumber}</span></p>
                      )}
                  </section>
              </main>
              </div>
              {/* Footer */}
              <footer className='not-prose mt-auto p-[0_15mm_5mm_15mm] pt-2 border-t print-border-black'>
                   <div className="grid grid-cols-4 gap-x-4 text-[6pt] text-gray-600 print-text-black footer-print-text">
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea1}</div>
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea2}</div>
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea3}</div>
                        <div className="whitespace-pre-wrap">{companyInfo?.printFooterArea4}</div>
                   </div>
              </footer>
           </div>
        </div>
      </div>
      <ReturnAddressDialog 
        open={isAddressDialogOpen}
        onOpenChange={setIsAddressDialogOpen}
        address={returnAddress}
        onSave={setReturnAddress}
      />
    </>
  );
}
