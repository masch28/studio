
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllCorporations } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Corporation, SupplierCertificate } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { getCertificateStatus } from '@/lib/utils';
import { cn } from '@/lib/utils';

type EnrichedCertificate = SupplierCertificate & {
    corporationName: string;
    status: 'expired' | 'expiringSoon' | 'valid';
    days: number;
}

function CertificateAuditPrintContent() {
  const [allCertificates, setAllCertificates] = useState<EnrichedCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  
  useEffect(() => {
    async function fetchData() {
        const corpData = await getAllCorporations();
        const flatCertificates = corpData.flatMap(corp => {
            return (corp.certificates || [])
                .filter(cert => cert.status === 'active') // Only include active certificates
                .map(cert => {
                    const { status, days } = getCertificateStatus(cert.expiryDate);
                    return {
                        ...cert,
                        corporationName: corp.name,
                        status: status,
                        days: days
                    }
                })
        });
        flatCertificates.sort((a,b) => a.days - b.days);
        setAllCertificates(flatCertificates);
        setLoading(false);
    }
    fetchData();
  }, []);
  
  const handlePrint = () => {
    window.print();
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <>
    <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
          }
           .prose-sm {
              font-size: 0.7rem;
          }
          .prose-sm table th, .prose-sm table td {
              padding: 4px 6px;
          }
        }
      `}</style>
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">Druckvorschau: Zertifikats-Audit</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose-sm dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">Zertifikats-Audit (Aktive Zertifikate)</h1>
                <p className="text-muted-foreground">Bericht erstellt am {format(new Date(), 'P', { locale })}. {allCertificates.length} Zertifikate gefunden.</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Lieferant</TableHead>
                                <TableHead>Zertifikatstyp</TableHead>
                                <TableHead>Gültigkeitsdatum</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {allCertificates.length > 0 ? (
                            allCertificates.map((cert) => (
                                <TableRow key={cert.id} className={cn(
                                    cert.status === 'expired' && 'bg-destructive/10 text-destructive',
                                    cert.status === 'expiringSoon' && 'bg-amber-500/10 text-amber-700'
                                )}>
                                    <TableCell>{cert.corporationName}</TableCell>
                                    <TableCell>{cert.type}</TableCell>
                                    <TableCell>{format(new Date(cert.expiryDate), 'P', { locale })}</TableCell>
                                    <TableCell>
                                        {cert.status === 'expired' ? `Seit ${cert.days} Tagen abgelaufen` :
                                         cert.status === 'expiringSoon' ? `Läuft in ${cert.days} Tagen ab` :
                                         `Gültig für ${cert.days} Tage`}
                                    </TableCell>
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24">
                                    Keine Zertifikate gefunden.
                                </TableCell>
                            </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
    </>
  );
}

export default function CertificateAuditPrintPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <CertificateAuditPrintContent />
        </Suspense>
    )
}
