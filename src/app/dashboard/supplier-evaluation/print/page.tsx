
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllCorporations, getCompanyInfo } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2, ArrowUp, ArrowDown, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Corporation, SupplierRating, SupplierEvaluation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import Image from 'next/image';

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
        'print:bg-white',
        rating === 'A' && 'bg-green-100 text-green-800 border-green-200',
        rating === 'B' && 'bg-yellow-100 text-yellow-800 border-yellow-200',
        rating === 'C' && 'bg-red-100 text-red-800 border-red-200',
    )} style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{rating}</Badge>
}

type SortKey = keyof EnrichedEvaluation | 'corporationName' | 'corporationType' | 'internalContactName' | 'scores.quality' | 'scores.delivery' | 'scores.price' | 'scores.service' | 'scores.sustainability' | 'scores.foodSafety' | 'certificateScore' | 'overallScore' | 'evaluator.name';

function SupplierEvaluationPrintPageContent() {
  const [allEvaluations, setAllEvaluations] = useState<EnrichedEvaluation[]>([]);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  
  const searchParams = useSearchParams();
  const yearFromUrl = searchParams.get('year') || 'all';

  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>({ key: 'corporationName', direction: 'asc'});


  useEffect(() => {
    async function fetchData() {
        const [corpData, companyInfoData] = await Promise.all([
          getAllCorporations(),
          getCompanyInfo(),
        ]);
        
        const evaluatableSuppliers = corpData.filter(c => !c.isExcludedFromEvaluation);
        
        const flatEvaluations = evaluatableSuppliers.flatMap(corp => 
            (corp.evaluations || []).map(ev => ({
                ...ev,
                corporationName: corp.name,
                corporationRating: corp.rating,
                corporationType: corp.type,
                internalContactName: corp.internalContact?.name,
            }))
        );

        setAllEvaluations(flatEvaluations);
        setCompanyInfo(companyInfoData);
        setLoading(false);
    }
    fetchData();
  }, []);
  
  const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
  }

  const sortedAndFilteredEvaluations = useMemo(() => {
    let items = allEvaluations;
    if (yearFromUrl !== 'all') {
      items = items.filter(ev => ev.evaluationYear === parseInt(yearFromUrl, 10));
    }
    if (sortConfig !== null) {
      items.sort((a, b) => {
        const aValue = getNestedValue(a, sortConfig.key);
        const bValue = getNestedValue(b, sortConfig.key);
        
        if (aValue === null || aValue === undefined || aValue === 'N/A') return 1;
        if (bValue === null || bValue === undefined || bValue === 'N/A') return -1;
        
        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return items;
  }, [allEvaluations, yearFromUrl, sortConfig]);

  const requestSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIndicator = (key: SortKey) => {
    if (!sortConfig || sortConfig.key !== key) {
        return null;
    }
    if (sortConfig.direction === 'asc') {
        return <ArrowUp className="h-3 w-3 ml-1" />;
    }
    return <ArrowDown className="h-3 w-3 ml-1" />;
  }

  const handlePrint = () => {
    window.print();
  }
  
  const handleExportCsv = () => {
    const headers = [
        "Kreditor", "Typ", "Bewertungsjahr", "Verantwortlicher", "Einstufung",
        "Qualität", "Lieferung", "Preis", "Service", "Nachhaltigkeit",
        "LM-Sicherheit", "Zertifikate", "Gesamt"
    ];

    const rows = sortedAndFilteredEvaluations.map(e => [
        `"${e.corporationName.replace(/"/g, '""')}"`,
        `"${e.corporationType || 'N/A'}"`,
        e.evaluationYear,
        `"${e.evaluator?.name || 'N/A'}"`,
        e.corporationRating,
        e.scores.quality,
        e.scores.delivery,
        e.scores.price,
        e.scores.service,
        e.scores.sustainability ?? 'N/A',
        e.scores.foodSafety ?? 'N/A',
        e.certificateScore.toFixed(0),
        e.overallScore.toFixed(2)
    ].join(','));
    
    const csvContent = "data:text/csv;charset=utf-8," 
        + headers.join(',') + "\n" 
        + rows.join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `lieferantenbewertung_${yearFromUrl === 'all' ? 'alle' : yearFromUrl}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
          thead {
            display: table-header-group;
          }
          .prose-sm {
              font-size: 0.7rem;
              -webkit-print-color-adjust: exact;
              color-adjust: exact;
          }
          .prose-sm table th, .prose-sm table td {
              padding: 4px 6px;
          }
        }
      `}</style>
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.supplierEvaluation}</h1>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExportCsv} disabled={sortedAndFilteredEvaluations.length === 0}>
                <FileDown className="mr-2 h-4 w-4" />
                {i18n.exportCSV}
            </Button>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                {i18n.printList}
            </Button>
        </div>
      </header>
       <div className="prose-sm dark:prose-invert max-w-none">
             <div className="mb-4 flex justify-between items-start">
                <div>
                    <h1 className="text-xl font-bold">{i18n.supplierEvaluation}</h1>
                    <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(sortedAndFilteredEvaluations.length))}</p>
                    {yearFromUrl !== 'all' && <p className="text-muted-foreground text-sm">Filter: Bewertungsjahr {yearFromUrl}</p>}
                </div>
                {companyInfo?.logoUrl && (
                    <div className="relative h-16 w-32">
                        <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                    </div>
                )}
            </div>

            <div className="mb-4 text-xs text-muted-foreground not-prose">
                <h3 className="font-semibold text-sm mb-2 text-foreground">Legende zur Einstufung:</h3>
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-sm bg-green-100 border border-green-200" style={{WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}></div>
                        <span>A-Lieferant (&gt;= 8.00 Punkte)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-sm bg-yellow-100 border border-yellow-200" style={{WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}></div>
                        <span>B-Lieferant (5.00 - 7.99 Punkte)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-sm bg-red-100 border border-red-200" style={{WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}></div>
                        <span>C-Lieferant (&lt; 5.00 Punkte)</span>
                    </div>
                </div>
            </div>

            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead><button className="flex items-center" onClick={() => requestSort('corporationName')}>Kreditor {getSortIndicator('corporationName')}</button></TableHead>
                                <TableHead><button className="flex items-center" onClick={() => requestSort('corporationType')}>Typ {getSortIndicator('corporationType')}</button></TableHead>
                                <TableHead><button className="flex items-center" onClick={() => requestSort('evaluationYear')}>Bewertungsjahr {getSortIndicator('evaluationYear')}</button></TableHead>
                                <TableHead><button className="flex items-center" onClick={() => requestSort('evaluator.name')}>Verantwortlicher {getSortIndicator('evaluator.name')}</button></TableHead>
                                <TableHead><button className="flex items-center" onClick={() => requestSort('corporationRating')}>Einstufung {getSortIndicator('corporationRating')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('scores.quality')}>Qualität (35%) {getSortIndicator('scores.quality')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('scores.delivery')}>Lieferung (20%) {getSortIndicator('scores.delivery')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('scores.price')}>Preis (15%) {getSortIndicator('scores.price')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('scores.service')}>Service (10%) {getSortIndicator('scores.service')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('scores.sustainability')}>Nachh. (5%) {getSortIndicator('scores.sustainability')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('scores.foodSafety')}>LM-Sich. (5%) {getSortIndicator('scores.foodSafety')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-end w-full" onClick={() => requestSort('certificateScore')}>Zert. (10%) {getSortIndicator('certificateScore')}</button></TableHead>
                                <TableHead><button className="flex items-center justify-center w-full font-bold" onClick={() => requestSort('overallScore')}>Gesamt {getSortIndicator('overallScore')}</button></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedAndFilteredEvaluations.length > 0 ? (
                            sortedAndFilteredEvaluations.map((evaluation) => (
                                <TableRow key={evaluation.id}>
                                    <TableCell className="font-medium">{evaluation.corporationName}</TableCell>
                                    <TableCell>{evaluation.corporationType || 'N/A'}</TableCell>
                                    <TableCell>{evaluation.evaluationYear}</TableCell>
                                    <TableCell>{evaluation.evaluator?.name || 'N/A'}</TableCell>
                                    <TableCell>
                                      <RatingBadge rating={evaluation.corporationRating} />
                                    </TableCell>
                                    <TableCell className="text-center">{evaluation.scores.quality}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.delivery}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.price}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.service}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.sustainability ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.scores.foodSafety ?? 'N/A'}</TableCell>
                                    <TableCell className="text-center">{evaluation.certificateScore.toFixed(0)}</TableCell>
                                    <TableCell className="text-center font-bold">{evaluation.overallScore.toFixed(2)}</TableCell>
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
