
'use client';

import { useEffect, useState, useMemo } from 'react';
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
        'print:border print:border-black',
        rating === 'A' && 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-200 dark:border-green-800',
        rating === 'B' && 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-800',
        rating === 'C' && 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-200 dark:border-red-800',
    )}>{rating}</Badge>
}

type EnrichedEvaluation = SupplierEvaluation & { corporationName: string; corporationRating: SupplierRating; };

export default function SupplierEvaluationPrintPage() {
  const [allEvaluations, setAllEvaluations] = useState<EnrichedEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  useEffect(() => {
    async function fetchData() {
        const data = await getAllCorporations();
        const evaluatableSuppliers = data.filter(c => c.type !== 'Kunde' && c.type !== 'Spedition');
        
        const flatEvaluations = evaluatableSuppliers.flatMap(corp => 
            (corp.evaluations || []).map(ev => ({
                ...ev,
                corporationName: corp.name,
                corporationRating: corp.rating,
            }))
        );

        flatEvaluations.sort((a, b) => b.evaluationYear - a.evaluationYear || a.corporationName.localeCompare(b.corporationName));
        setAllEvaluations(flatEvaluations);
        
        const years = [...new Set(flatEvaluations.map(ev => ev.evaluationYear))].sort((a,b) => b - a);
        setAvailableYears(years);

        setLoading(false);
    }
    fetchData();
  }, []);

  const filteredEvaluations = useMemo(() => {
    if (selectedYear === 'all') {
      return allEvaluations;
    }
    return allEvaluations.filter(ev => ev.evaluationYear === parseInt(selectedYear, 10));
  }, [allEvaluations, selectedYear]);
  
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
              font-size: 0.8rem;
          }
        }
      `}</style>
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.supplierEvaluation}</h1>
        <div className="flex items-center gap-2">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Jahr filtern..." />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Alle Jahre</SelectItem>
                    {availableYears.map(year => (
                        <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                {i18n.printList}
            </Button>
        </div>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.supplierEvaluation}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(filteredEvaluations.length))}</p>
                 {selectedYear !== 'all' && <p className="text-muted-foreground text-sm">Filter: Bewertungsjahr {selectedYear}</p>}
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[150px]">Dienstleister</TableHead>
                                <TableHead>Jahr</TableHead>
                                <TableHead>Einstufung</TableHead>
                                <TableHead className="text-center">Gesamt</TableHead>
                                <TableHead className="text-center">Qualität</TableHead>
                                <TableHead className="text-center">Lieferung</TableHead>
                                <TableHead className="text-center">Preis</TableHead>
                                <TableHead className="text-center">Service</TableHead>
                                <TableHead className="text-center">Nachhaltigkeit</TableHead>
                                <TableHead className="text-center">LM-Sicherheit</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredEvaluations.length > 0 ? (
                            filteredEvaluations.map((evaluation) => (
                                <TableRow key={evaluation.id}>
                                    <TableCell className="font-medium">{evaluation.corporationName}</TableCell>
                                    <TableCell>{evaluation.evaluationYear}</TableCell>
                                    <TableCell><RatingBadge rating={evaluation.corporationRating} /></TableCell>
                                    <TableCell className="text-center font-bold">{evaluation.overallScore.toFixed(2)}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.quality ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.delivery ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.price ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.service ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.sustainability ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.foodSafety ?? 'N/A'}</TableCell>
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={10} className="text-center h-24">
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
