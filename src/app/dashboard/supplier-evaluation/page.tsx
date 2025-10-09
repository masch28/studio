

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
import { Loader2, Star, CheckCircle, AlertTriangle, Printer, ArrowUp, ArrowDown, Search, X } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState, getFilteredRowModel } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';

const SortableHeader = ({ column, children }: { column: any, children: React.ReactNode }) => {
    const isSorted = column.getIsSorted();
    return (
        <Button variant="ghost" onClick={() => column.toggleSorting(isSorted === 'asc')}>
            {children}
            {isSorted === 'asc' ? <ArrowUp className="ml-2 h-4 w-4" /> : isSorted === 'desc' ? <ArrowDown className="ml-2 h-4 w-4" /> : null}
        </Button>
    )
}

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

type EnrichedEvaluation = SupplierEvaluation & { corporationName: string; corporationRating: SupplierRating; corporationType?: string };

export default function SupplierEvaluationPage() {
  const { i18n, language } = useI18n();
  const [allEvaluations, setAllEvaluations] = useState<EnrichedEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const { refreshKey } = useRefresh();
  const router = useRouter();
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const locale = language === 'de' ? de : enUS;


  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getAllCorporations();
      const evaluatableSuppliers = data.filter(c => !c.isExcludedFromEvaluation);

      const flatEvaluations = evaluatableSuppliers.flatMap(corp => 
        (corp.evaluations || []).map(ev => ({
            ...ev,
            corporationName: corp.name,
            corporationRating: corp.rating,
            corporationType: corp.type,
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

  const columns: ColumnDef<EnrichedEvaluation>[] = useMemo(() => [
    {
        accessorKey: 'corporationName',
        header: ({ column }) => <SortableHeader column={column}>Dienstleister</SortableHeader>,
        cell: ({ row }) => <div className="font-medium">{row.original.corporationName}</div>
    },
    {
        accessorKey: 'corporationType',
        header: ({ column }) => <SortableHeader column={column}>Typ</SortableHeader>,
        cell: ({ row }) => {
            const type = row.original.corporationType;
            if (!type) return 'N/A';
            const translatedType = i18n[type.toLowerCase() as keyof typeof i18n] || type;
            return <Badge variant="outline">{translatedType}</Badge>;
        }
    },
    {
        accessorKey: 'evaluationYear',
        header: ({ column }) => <SortableHeader column={column}>Bewertungsjahr</SortableHeader>,
        cell: ({ row }) => row.original.evaluationYear,
    },
    {
        accessorKey: 'corporationRating',
        header: ({ column }) => <SortableHeader column={column}>Einstufung</SortableHeader>,
        cell: ({ row }) => <RatingBadge rating={row.original.corporationRating} />
    },
    {
        accessorKey: 'overallScore',
        header: ({ column }) => <SortableHeader column={column}>Gesamtpunktzahl</SortableHeader>,
        cell: ({ row }) => (
            <div className="flex items-center gap-2">
                <StarDisplay score={row.original.overallScore ?? 0} />
                <span className="text-xs text-muted-foreground">({(row.original.overallScore ?? 0).toFixed(2)})</span>
            </div>
        )
    },
    {
        accessorKey: 'date',
        header: ({ column }) => <SortableHeader column={column}>Bewertet am</SortableHeader>,
        cell: ({ row }) => format(new Date(row.original.date), 'dd.MM.yyyy', { locale })
    }
  ], [i18n, locale]);

  const table = useReactTable({
    data: filteredEvaluations,
    columns,
    state: { 
        sorting,
        globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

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
               <div className="flex items-center py-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Suche nach Lieferant, Jahr..."
                    value={globalFilter}
                    onChange={(event) => setGlobalFilter(event.target.value)}
                    className="pl-10 pr-10"
                  />
                  {globalFilter && (
                      <Button 
                          variant="ghost" 
                          size="icon" 
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                          onClick={() => setGlobalFilter('')}
                      >
                          <X className="h-4 w-4" />
                      </Button>
                  )}
                </div>
              </div>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    {table.getHeaderGroups().map(headerGroup => (
                        <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map(header => (
                                <TableHead key={header.id}>
                                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows?.length ? (
                      table.getRowModel().rows.map((row) => (
                         <TooltipProvider key={row.id}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <TableRow
                                        className="cursor-pointer hover:bg-accent/50"
                                        onClick={() => handleRowClick(row.original.corporationId)}
                                    >
                                        {row.getVisibleCells().map(cell => (
                                            <TableCell key={cell.id}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Details für {row.original.corporationName} anzeigen und Bewertungen bearbeiten.</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={columns.length} className="h-24 text-center">
                          Keine Bewertungen für die ausgewählte Filterung gefunden.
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
