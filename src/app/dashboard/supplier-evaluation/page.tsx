
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAllCorporations } from '@/lib/actions';
import type { Corporation, SupplierRating, SupplierEvaluation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, Star, CheckCircle, AlertTriangle, Printer } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

const StarDisplay = ({ score }: { score: number }) => {
  const scaledScore = score / 2;
  const fullStars = Math.floor(scaledScore);
  const halfStar = scaledScore % 1 >= 0.5;
  const emptyStars = Math.max(0, 5 - fullStars - (halfStar ? 1 : 0));

  return (
    <div className="flex items-center">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`full-${i}`} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
      ))}
      {halfStar && <Star key="half" className="h-4 w-4 text-yellow-400" style={{ clipPath: 'inset(0 50% 0 0)' }} />}
      {[...Array(emptyStars > 0 ? emptyStars : 0)].map((_, i) => (
        <Star key={`empty-${i}`} className="h-4 w-4 text-muted-foreground/30" />
      ))}
    </div>
  );
};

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
        rating === 'A' && 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-200 dark:border-green-800',
        rating === 'B' && 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-800',
        rating === 'C' && 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-200 dark:border-red-800',
    )}>{rating}</Badge>
}

type EnrichedEvaluation = SupplierEvaluation & { corporationName: string; corporationRating: SupplierRating; };

export default function SupplierEvaluationPage() {
  const { i18n } = useI18n();
  const [allEvaluations, setAllEvaluations] = useState<EnrichedEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const { refreshKey } = useRefresh();
  const router = useRouter();
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllCorporations();
      const evaluatableSuppliers = data.filter(c => c.type !== 'Kunde' && c.type !== 'Spedition');

      const flatEvaluations = evaluatableSuppliers.flatMap(corp => 
        (corp.evaluations || []).map(ev => ({
            ...ev,
            corporationName: corp.name,
            corporationRating: corp.rating,
        }))
      );

      flatEvaluations.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      const years = [...new Set(flatEvaluations.map(ev => ev.evaluationYear))].sort((a,b) => b - a);
      setAvailableYears(years);

      if (years.length > 0) {
        setSelectedYear(String(years[0]));
      } else {
        setSelectedYear('all');
      }
      setAllEvaluations(flatEvaluations);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);
  
  const filteredEvaluations = useMemo(() => {
    if (selectedYear === 'all') {
      return allEvaluations;
    }
    return allEvaluations.filter(ev => ev.evaluationYear === parseInt(selectedYear, 10));
  }, [allEvaluations, selectedYear]);

  const handleRowClick = (corporationId: string) => {
    router.push(`/dashboard/service-providers/${corporationId}`);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <h1 className="text-xl font-semibold">{i18n.supplierEvaluation}</h1>
        </div>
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
            <Button variant="outline" asChild>
                <Link href={`/dashboard/supplier-evaluation/print?year=${selectedYear}`} target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.printList}
                </Link>
            </Button>
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Lieferanten-Bewertungen</CardTitle>
              <CardDescription>
                Eine Liste aller Bewertungen, sortiert nach Datum.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Dienstleister</TableHead>
                      <TableHead>Bewertungsjahr</TableHead>
                      <TableHead>Einstufung</TableHead>
                      <TableHead>Gesamtpunktzahl</TableHead>
                      <TableHead>Bewertet am</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEvaluations.length > 0 ? (
                      filteredEvaluations.map((evaluation) => (
                         <TooltipProvider key={evaluation.id}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <TableRow
                                        className="cursor-pointer hover:bg-accent/50"
                                        onClick={() => handleRowClick(evaluation.corporationId)}
                                    >
                                        <TableCell className="font-medium">{evaluation.corporationName}</TableCell>
                                        <TableCell>{evaluation.evaluationYear}</TableCell>
                                        <TableCell>
                                            <RatingBadge rating={evaluation.corporationRating} />
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <StarDisplay score={evaluation.overallScore ?? 0} />
                                                <span className="text-xs text-muted-foreground">({(evaluation.overallScore ?? 0).toFixed(2)})</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {format(new Date(evaluation.date), 'P')}
                                        </TableCell>
                                    </TableRow>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Details für {evaluation.corporationName} anzeigen und Bewertungen bearbeiten.</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                          Keine Bewertungen für das ausgewählte Jahr gefunden.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
