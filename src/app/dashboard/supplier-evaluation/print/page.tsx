
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllCorporations } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format, getYear } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Corporation, SupplierRating, SupplierEvaluation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type EnrichedEvaluation = SupplierEvaluation & { corporationName: string; corporationRating: SupplierRating; corporationType?: string; internalContactName?: string; };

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
        'print:font-normal',
        rating === 'A' && 'print:bg-green-100 print:text-green-800 print:border-green-200',
        rating === 'B' && 'print:bg-yellow-100 print:text-yellow-800 print:border-yellow-200',
        rating === 'C' && 'print:bg-red-100 print:text-red-800 print:border-red-200',
    )}>{rating}</Badge>
}

function SupplierEvaluationPrintPageContent() {
  const [allEvaluations, setAllEvaluations] = useState<EnrichedEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  
  const searchParams = useSearchParams();
  const yearFromUrl = searchParams.get('year') || 'all';

  useEffect(() => {
    async function fetchData() {
        const data = await getAllCorporations();
        const evaluatableSuppliers = data.filter(c => c.type !== 'Kunde' && c.type !== 'Spedition');
        
        const flatEvaluations = evaluatableSuppliers.flatMap(corp => 
            (corp.evaluations || []).map(ev => ({
                ...ev,
                corporationName: corp.name,
                corporationRating: corp.rating,
                corporationType: corp.type,
                internalContactName: corp.internalContact?.name,
            }))
        );

        flatEvaluations.sort((a, b) => b.evaluationYear - a.evaluationYear || a.corporationName.localeCompare(b.corporationName));
        setAllEvaluations(flatEvaluations);
        setLoading(false);
    }
    fetchData();
  }, []);

  const filteredEvaluations = useMemo(() => {
    if (yearFromUrl === 'all') {
      return allEvaluations;
    }
    return allEvaluations.filter(ev => ev.evaluationYear === parseInt(yearFromUrl, 10));
  }, [allEvaluations, yearFromUrl]);
  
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
            size: A4 landscape;
            margin: 1cm;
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
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.supplierEvaluation}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose-sm dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.supplierEvaluation}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(filteredEvaluations.length))}</p>
                 {yearFromUrl !== 'all' && <p className="text-muted-foreground text-sm">Filter: Bewertungsjahr {yearFromUrl}</p>}
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Kreditor</TableHead>
                                <TableHead>Typ</TableHead>
                                <TableHead>Zuständig</TableHead>
                                <TableHead>Bewertungsjahr</TableHead>
                                <TableHead>Einstufung</TableHead>
                                <TableHead className="text-center">Qualität</TableHead>
                                <TableHead className="text-center">Lieferzuverlässigkeit</TableHead>
                                <TableHead className="text-center">Preis</TableHead>
                                <TableHead className="text-center">Service</TableHead>
                                <TableHead className="text-center">Nachhaltigkeit</TableHead>
                                <TableHead className="text-center">LM-Sicherheit</TableHead>
                                <TableHead className="text-center font-bold">Punktzahl</TableHead>
                                <TableHead>Kommentare</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredEvaluations.length > 0 ? (
                            filteredEvaluations.map((evaluation) => (
                                <TableRow key={evaluation.id}>
                                    <TableCell className="font-medium">{evaluation.corporationName}</TableCell>
                                    <TableCell>{evaluation.corporationType || 'N/A'}</TableCell>
                                    <TableCell>{evaluation.internalContactName || 'N/A'}</TableCell>
                                    <TableCell>{evaluation.evaluationYear}</TableCell>
                                    <TableCell>
                                      <RatingBadge rating={evaluation.corporationRating} />
                                    </TableCell>
                                    <TableCell className="text-center">{evaluation.scores.quality ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.delivery ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.price ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.service ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.sustainability ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.foodSafety ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center font-bold">{evaluation.overallScore.toFixed(2)}</TableCell>
                                    <TableCell className="max-w-[200px] truncate">{evaluation.notes}</TableCell>
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={13} className="text-center h-24">
                                {i18n.noResults}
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

export default function SupplierEvaluationPrintPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <SupplierEvaluationPrintPageContent />
        </Suspense>
    )
}
