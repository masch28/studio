

'use client';

import { getGaugeById, getCompanyInfo } from '@/lib/data';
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
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';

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
  const { language } = useI18n();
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
    setPrintTimestamp(format(now, 'PPP p', { locale }));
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
                    if (gaugeResult.responsible) {
                        setReturnAddress(prev => ({ ...prev, attention: gaugeResult.responsible.name }))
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
    <div className="bg-background min-h-screen p-4 md:p-8 print:p-0">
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

       <div className="max-w-4xl mx-auto">
            <div className="prose dark:prose-invert max-w-none bg-card p-8 rounded-lg shadow-sm print:p-0 print:shadow-none print:border-none print:h-full print:flex print:flex-col">
                <header className="border-b pb-4 mb-6 not-prose print:border-b-2 print:border-black">
                    <div className="flex justify-between items-start">
                         <div>
                            <h2 className="text-2xl print:text-xl font-bold text-primary">Service Delivery Note</h2>
                            <p className="text-sm print:text-xs text-muted-foreground print:text-black">Number: {deliveryNoteNumber}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            {companyInfo?.logoUrl && (
                                <div className="relative h-16 w-32">
                                    <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                                </div>
                            )}
                            <div className='text-right text-sm print:text-xs'>
                                <p className="font-semibold">{returnAddress.company}</p>
                                <p className="text-muted-foreground print:text-black">{returnAddress.street}</p>
                                <p className="text-muted-foreground print:text-black">{returnAddress.city}</p>
                            </div>
                        </div>
                    </div>
                </header>

                <main className='flex-grow'>
                    <section className='not-prose grid grid-cols-2 gap-x-8 gap-y-6 text-sm print:text-xs'>
                        <div className="space-y-1">
                            <h3 className="font-semibold text-base print:text-sm flex items-center gap-2"><Building className="h-4 w-4 text-primary"/> Service Provider</h3>
                            <div className='p-3 bg-muted/50 rounded-md print:bg-transparent print:p-0'>
                                <p className="font-bold">{serviceProvider!.name}</p>
                                <p>{serviceProvider!.address}</p>
                                <p>{serviceProvider!.zip} {serviceProvider!.city}</p>
                                <p className='mt-1'>Attn: {serviceProvider!.contactPerson}</p>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold text-base print:text-sm flex items-center gap-2"><Home className="h-4 w-4 text-primary"/> Return Address</h3>
                                <Dialog open={isAddressDialogOpen} onOpenChange={setIsAddressDialogOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 print:hidden">
                                            <Pencil className="h-4 w-4" />
                                            <span className="sr-only">Edit Return Address</span>
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Edit Return Address</DialogTitle>
                                            <DialogDescription>
                                                Make changes to the return address for this delivery note.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 py-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="company">Company Name</Label>
                                                <Input id="company" name="company" value={returnAddress.company} onChange={handleAddressChange} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="street">Street Address</Label>
                                                <Input id="street" name="street" value={returnAddress.street} onChange={handleAddressChange} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="city">City & ZIP Code</Label>
                                                <Input id="city" name="city" value={returnAddress.city} onChange={handleAddressChange} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="attention">Attention</Label>
                                                <Input id="attention" name="attention" value={returnAddress.attention} onChange={handleAddressChange} />
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <DialogClose asChild>
                                                <Button>Done</Button>
                                            </DialogClose>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                            <div className='p-3 bg-muted/50 rounded-md print:bg-transparent print:p-0'>
                                <p className="font-bold">{returnAddress.company}</p>
                                <p>{returnAddress.street}</p>
                                <p>{returnAddress.city}</p>
                                <p className='mt-1'>Attn: {returnAddress.attention}</p>
                            </div>
                        </div>
                    </section>
                    
                    <section className='not-prose mt-6'>
                        <h3 className="font-semibold text-base print:text-sm flex items-center gap-2 mb-2"><Package className="h-4 w-4 text-primary"/> Item for Service</h3>
                        <div className="border rounded-lg text-sm print:text-xs print:border-black">
                            <div className="grid grid-cols-2 p-3 gap-3">
                                <div className="border-r pr-3 print:border-r-black">
                                    <p className="text-xs text-muted-foreground print:text-black">Gauge Name</p>
                                    <p className="font-mono font-semibold">{gauge.name}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground print:text-black">Item Number</p>
                                    <p className="font-mono font-semibold">{gauge.itemNumber}</p>
                                </div>
                                <div className="border-r pr-3 pt-3 border-t print:border-r-black print:border-t-black">
                                    <p className="text-xs text-muted-foreground print:text-black">Serial Number</p>
                                    <p className="font-mono font-semibold">{gauge.serialNumber}</p>
                                </div>
                                <div className="pt-3 border-t print:border-t-black">
                                    <p className="text-xs text-muted-foreground print:text-black">Supplier</p>
                                    <p className="font-mono font-semibold">{gauge.supplier}</p>
                                </div>
                            </div>
                        </div>
                    </section>
                    
                    <section className='not-prose mt-6'>
                        <h3 className="font-semibold text-base print:text-sm flex items-center gap-2 mb-2"><FileText className="h-4 w-4 text-primary"/> Service Details</h3>
                        <div className="border rounded-lg p-3 space-y-2 text-sm print:text-xs print:border-black">
                            <div className="flex justify-between">
                                <span className="font-medium text-muted-foreground print:text-black">Service Type</span>
                                <span className='font-mono'>Calibration / Repair</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="font-medium text-muted-foreground print:text-black">Date Sent</span>
                                <span className='font-mono'>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'PPP', { locale }) : format(new Date(), 'PPP', { locale })}</span>
                            </div>
                            {gauge.expectedReturnDate && (
                                <div className="flex justify-between">
                                    <span className="font-medium text-muted-foreground print:text-black">Expected Return Date</span>
                                    <span className='font-mono'>{format(new Date(gauge.expectedReturnDate), 'PPP', { locale })}</span>
                                </div>
                            )}
                            {gauge.serviceNotes && (
                                <div className="space-y-1 pt-2 border-t mt-2 print:border-t-black">
                                    <h3 className='font-medium text-muted-foreground print:text-black'>Notes / Instructions</h3>
                                    <p className='p-2 bg-muted/50 rounded-md text-xs print:p-0 print:bg-transparent'>{gauge.serviceNotes}</p>
                                </div>
                            )}
                        </div>
                    </section>
                </main>

                <footer className='not-prose mt-12 pt-6 border-t print:border-t-black print:text-black'>
                    <div className="grid grid-cols-4 gap-4 text-[9px] print:text-[7px]">
                        <div>
                            <p className="font-bold">Geschäftsführer:</p>
                            <p>Stephan Ellerhold</p>
                            <p>Niels Eickhoff</p>
                            <p className="mt-2">HRB 215850 Amtsgericht Oldenburg</p>
                        </div>
                        <div>
                            <p className="font-bold">Commerzbank AG Oldenburg</p>
                            <p>Kontonummer: 080 038 5700</p>
                            <p>Bankleitzahl: 850 400 00</p>
                            <p>SWIFT: COBADEFF</p>
                            <p>IBAN: DE28 8504 0000 0800 3857 00</p>
                        </div>
                        <div>
                             <p className="font-bold">Landesbank Baden-Württemberg</p>
                            <p>Kontonummer: 405 396 539</p>
                            <p>Bankleitzahl: 600 501 01</p>
                            <p>SWIFT: SOLADEST600</p>
                            <p>IBAN: DE96600501010405396539</p>
                        </div>
                         <div className="text-muted-foreground print:text-black">
                            Soweit in der Rechnung keine MwSt. ausgewiesen ist, liegt eine Steuerbefreiung nach §4 Nr. 1a, b i. V. m. §6, §6a vor. Entgeltminderungen ergeben sich aus unseren aktuellen Rahmen- oder Konditionsvereinbarungen.
                        </div>
                    </div>
                </footer>
                <div className="hidden print:block text-center text-xs text-gray-500 mt-4">
                    Generated on {printTimestamp}
                </div>
            </div>
        </div>
    </div>
  );
}
