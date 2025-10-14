

'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { format, isPast, differenceInDays } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Printer, Loader2, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { Corporation, SupplierRating } from '@/lib/types';
import { getCorporationById, getCompanyInfo } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SupplierPerformanceChart } from '@/components/supplier-performance-chart';
import { calculateCertificateScore } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

const RatingBadge = ({ rating }: { rating: SupplierRating }) => {
    const getVariant = () => {
        switch (rating) {
            case 'A': return 'secondary';
            case 'B': return 'default';
            case 'C': return 'destructive';
            default: return 'outline';
        }
    }
    return <Badge variant={getVariant()} className={cn(
        'text-base',
        rating === 'A' && 'bg-green-100 text-green-800 border-green-200',
        rating === 'B' && 'bg-yellow-100 text-yellow-800 border-yellow-200',
        rating === 'C' && 'bg-red-100 text-red-800 border-red-200',
    )}>{rating}</Badge>
}

export default function SupplierScorecardPage() {
  const params = useParams<{ id: string }>();
  const [corporation, setCorporation] = useState<Corporation | null>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const [corpData, companyInfoData] = await Promise.all([
            getCorporationById(params.id),
            getCompanyInfo()
        ]);
        if (!corpData) {
            notFound();
        }
        setCorporation(corpData);
        setCompanyInfo(companyInfoData);
        setLoading(false);
    }
    fetchData();
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  }

  if (loading || !corporation) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">{i18n.loadingPrintView}...</span>
      </div>
    );
  }
  
  const hasEvaluations = corporation.evaluations && corporation.evaluations.length > 0;
  const hasCertificates = corporation.certificates && corporation.certificates.length > 0;
  const latestEvaluation = hasEvaluations ? corporation.evaluations[0] : null;

  // Real-time calculation for the latest evaluation display
  const realTimeCertScore = calculateCertificateScore(corporation.certificateRelevance, corporation.certificates || []);
  const ratingScore = latestEvaluation ? (latestEvaluation.evaluationScore * 0.9) + (realTimeCertScore * 0.1) : 0;
  
  function getSupplierRating(score: number): SupplierRating {
    if (score === 0) return 'N/A';
    if (score >= 8) return 'A';
    if (score >= 5) return 'B';
    return 'C';
  }

  const realTimeRating = getSupplierRating(ratingScore);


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
    <div className="bg-background p-4 md:p-8 print:p-0">
        <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
            <div className='flex items-center gap-4'>
                <Button variant="outline" size="icon" asChild>
                    <Link href={`/dashboard/service-providers/${corporation.id}`}>
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">{i18n.back}</span>
                    </Link>
                </Button>
                 <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: Scorecard {corporation.name}</h1>
            </div>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                {i18n.print}
            </Button>
        </header>
         <div className="prose-sm dark:prose-invert max-w-none bg-card p-8 rounded-lg shadow-sm print:shadow-none print:p-0 print:bg-transparent print:border-none print:text-xs">
            <header className="not-prose border-b pb-4 mb-6">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-muted-foreground font-semibold uppercase print:text-[10pt]">Lieferanten-Scorecard</p>
                        <h1 className="text-xl font-bold tracking-tight text-foreground print:text-[14pt] mt-1">{corporation.name}</h1>
                        <p className="text-sm text-muted-foreground">{corporation.address}, {corporation.zip} {corporation.city}</p>
                    </div>
                     <div className='text-right'>
                        {realTimeRating !== 'N/A' && <RatingBadge rating={realTimeRating} />}
                        {companyInfo?.logoUrl && (
                            <div className="relative h-12 w-24 mt-2">
                                <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <main className="space-y-6 not-prose">
                {hasEvaluations ? (
                    <>
                         <section>
                             <h2 className="text-base font-semibold border-b pb-1 mb-2">Letzte Bewertung ({latestEvaluation?.evaluationYear})</h2>
                            <div className="p-4 border rounded-lg space-y-2 bg-muted/50">
                                {latestEvaluation!.salesVolume && (
                                     <div className="flex justify-between items-center"><span className="text-muted-foreground">Umsatzvolumen ({latestEvaluation?.evaluationYear})</span><span className="font-medium">{new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' }).format(latestEvaluation!.salesVolume)}</span></div>
                                )}
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Bewertungspunkte (Kriterien)</span><span className="font-medium">{latestEvaluation!.evaluationScore.toFixed(2)} / 9.00</span></div>
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Zertifikate-Score (aktuell)</span><span className="font-medium">{realTimeCertScore.toFixed(2)} / 1.00</span></div>
                                <Separator />
                                <div className="flex justify-between items-center"><span className="font-bold">Gesamtpunktzahl (aktuell)</span><span className="font-bold text-lg">{ratingScore.toFixed(2)} / 10.00</span></div>
                            </div>
                        </section>
                        <section className="page-break-inside-avoid">
                             <h2 className="text-base font-semibold border-b pb-1 mb-2">Performance-Verlauf</h2>
                            <SupplierPerformanceChart evaluations={corporation.evaluations || []} />
                        </section>
                        
                        <section className="page-break-before">
                            <h2 className="text-base font-semibold border-b pb-1 mb-2">Historische Bewertungen</h2>
                            <div className="border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Jahr</TableHead>
                                            <TableHead className="text-right">Qualität (35%)</TableHead>
                                            <TableHead className="text-right">Lieferung (20%)</TableHead>
                                            <TableHead className="text-right">Preis (15%)</TableHead>
                                            <TableHead className="text-right">Service (10%)</TableHead>
                                            <TableHead className="text-right">Nachh. (5%)</TableHead>
                                            <TableHead className="text-right">LM (5%)</TableHead>
                                            <TableHead className="text-right">Zertifikate (10%)</TableHead>
                                            <TableHead className="text-right font-bold">Gesamt</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {corporation.evaluations?.map(e => (
                                            <TableRow key={e.id}>
                                                <TableCell className="font-semibold">{e.evaluationYear}</TableCell>
                                                <TableCell className="text-right">{e.scores.quality}</TableCell>
                                                <TableCell className="text-right">{e.scores.delivery}</TableCell>
                                                <TableCell className="text-right">{e.scores.price}</TableCell>
                                                <TableCell className="text-right">{e.scores.service}</TableCell>
                                                <TableCell className="text-right">{e.scores.sustainability ?? 'N/A'}</TableCell>
                                                <TableCell className="text-right">{e.scores.foodSafety ?? 'N/A'}</TableCell>
                                                <TableCell className="text-right">{e.certificateScore.toFixed(2)}</TableCell>
                                                <TableCell className="text-right font-bold">{e.overallScore.toFixed(2)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </section>
                    </>
                ) : (
                    <div className="text-center py-12 text-muted-foreground">
                        Für diesen Lieferanten sind keine Bewertungsdaten verfügbar.
                    </div>
                )}
                
                {hasCertificates && (
                     <section className="page-break-before">
                        <h2 className="text-base font-semibold border-b pb-1 mb-2">Zertifikate ({corporation.certificates?.length})</h2>
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Zertifikatstyp</TableHead>
                                        <TableHead className="text-right">Gültig bis</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {corporation.certificates?.filter(c => c.status === 'active').map(cert => {
                                      const isExpired = isPast(new Date(cert.expiryDate));
                                      const daysToExpiry = differenceInDays(new Date(cert.expiryDate), new Date());
                                      const isExpiringSoon = !isExpired && daysToExpiry < 30;
                                      return (
                                        <TableRow key={cert.id} className={cn(
                                            isExpired && 'bg-red-500/10',
                                            isExpiringSoon && 'bg-amber-500/10'
                                        )}>
                                            <TableCell className="font-medium flex items-center gap-2">
                                                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                                                {cert.type}
                                            </TableCell>
                                            <TableCell className={cn("text-right", isExpired && 'text-red-600 font-bold', isExpiringSoon && 'text-amber-600 font-bold')}>
                                                {format(new Date(cert.expiryDate), 'P', { locale })}
                                                {isExpired && ' (Abgelaufen)'}
                                                {isExpiringSoon && ` (in ${daysToExpiry} Tagen)`}
                                            </TableCell>
                                        </TableRow>
                                      )
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </section>
                )}

            </main>
            
            <footer className="not-prose text-center text-[10px] text-gray-500 pt-8 mt-8 border-t">
                Scorecard für {corporation.name} - Erstellt mit QontrolX am {format(new Date(), 'P p', { locale })}
            </footer>
         </div>
    </div>
    </>
  );
}
