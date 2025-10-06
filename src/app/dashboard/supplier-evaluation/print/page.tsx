'use client';

import { useEffect, useState } from 'react';
import { getAllCorporations } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2, Star, CheckCircle, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Corporation, SupplierRating } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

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

export default function SupplierEvaluationPrintPage() {
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const data = await getAllCorporations();
        const evaluatableSuppliers = data.filter(c => c.type !== 'Kunde' && c.type !== 'Spedition');
        setCorporations(evaluatableSuppliers);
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
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.supplierEvaluation}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.supplierEvaluation}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(corporations.length))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Dienstleister</TableHead>
                                <TableHead>Einstufung</TableHead>
                                <TableHead>Typ</TableHead>
                                <TableHead>Letzte Punktzahl</TableHead>
                                <TableHead>Status für {new Date().getFullYear() - 1}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {corporations.length > 0 ? (
                            corporations.map((corp) => (
                                <TableRow key={corp.id}>
                                    <TableCell className="font-medium">{corp.name}</TableCell>
                                    <TableCell><RatingBadge rating={corp.rating} /></TableCell>
                                    <TableCell>{corp.type}</TableCell>
                                    <TableCell>{(corp.averageScore ?? 0).toFixed(2)}</TableCell>
                                    <TableCell>
                                        {corp.evaluationStatusForCurrentYear === 'Evaluated' ? (
                                            <div className="flex items-center gap-2 text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Bewertet</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-amber-600">
                                            <AlertTriangle className="h-4 w-4" />
                                            <span>Ausstehend</span>
                                            </div>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center h-24">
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
  );
}
