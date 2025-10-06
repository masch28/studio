'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAllCorporations } from '@/lib/actions';
import type { Corporation, SupplierRating } from '@/lib/types';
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

const StarDisplay = ({ score }: { score: number }) => {
  // Scale score from 1-10 to 1-5 for star display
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

export default function SupplierEvaluationPage() {
  const { i18n } = useI18n();
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [loading, setLoading] = useState(true);
  const { refreshKey } = useRefresh();
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllCorporations();
      // Filter for suppliers who can be evaluated (not 'Kunde' or 'Spedition')
      const evaluatableSuppliers = data.filter(c => c.type !== 'Kunde' && c.type !== 'Spedition');
      setCorporations(evaluatableSuppliers);
      setLoading(false);
    }
    fetchData();
  }, [refreshKey]);

  const handleRowClick = (id: string) => {
    router.push(`/dashboard/service-providers/${id}`);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <h1 className="text-xl font-semibold">{i18n.supplierEvaluation}</h1>
        </div>
         <Button variant="outline" asChild>
            <Link href="/dashboard/supplier-evaluation/print" target="_blank">
                <Printer className="mr-2 h-4 w-4" />
                {i18n.printList}
            </Link>
        </Button>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Lieferanten-Übersicht</CardTitle>
              <CardDescription>
                Eine Liste aller bewertbaren Dienstleister und deren durchschnittliche Leistungsbewertung.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Dienstleister</TableHead>
                      <TableHead>Einstufung</TableHead>
                      <TableHead>Typ</TableHead>
                      <TableHead>Durchschnitt</TableHead>
                      <TableHead>Status (für {new Date().getFullYear() - 1})</TableHead>
                      <TableHead className="text-right">Aktion</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {corporations.length > 0 ? (
                      corporations.map((corp) => (
                         <TooltipProvider key={corp.id}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <TableRow
                                        className="cursor-pointer"
                                        onClick={() => handleRowClick(corp.id)}
                                    >
                                        <TableCell className="font-medium">{corp.name}</TableCell>
                                        <TableCell>
                                            <RatingBadge rating={corp.rating} />
                                        </TableCell>
                                        <TableCell>{corp.type}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <StarDisplay score={corp.averageScore ?? 0} />
                                                <span className="text-xs text-muted-foreground">({(corp.averageScore ?? 0).toFixed(2)})</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                          {corp.evaluationStatusForCurrentYear === 'Evaluated' ? (
                                            <div className="flex items-center gap-2 text-green-600">
                                              <CheckCircle className="h-4 w-4" />
                                              <span className="text-sm font-medium">Bewertet</span>
                                            </div>
                                          ) : (
                                            <div className="flex items-center gap-2 text-amber-600">
                                              <AlertTriangle className="h-4 w-4" />
                                              <span className="text-sm font-medium">Bewertung ausstehend</span>
                                            </div>
                                          )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {corp.evaluationStatusForCurrentYear === 'Pending' && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRowClick(corp.id);
                                                    }}
                                                >
                                                    Bewerten
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Details für {corp.name} anzeigen und Bewertungen hinzufügen.</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          Keine Dienstleister zur Bewertung gefunden.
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
