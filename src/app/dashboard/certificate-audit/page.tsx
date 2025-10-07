
'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { ArrowUp, ArrowDown, Search, X, Printer, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Corporation, SupplierCertificate } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { getAllCorporations } from '@/lib/actions';
import { getCertificateStatus } from '@/lib/utils';
import Link from 'next/link';

const SortableHeader = ({ column, children }: { column: any, children: React.ReactNode }) => {
    const isSorted = column.getIsSorted();
    return (
        <Button variant="ghost" onClick={() => column.toggleSorting(isSorted === 'asc')}>
            {children}
            {isSorted === 'asc' ? <ArrowUp className="ml-2 h-4 w-4" /> : isSorted === 'desc' ? <ArrowDown className="ml-2 h-4 w-4" /> : null}
        </Button>
    )
}

type EnrichedCertificate = SupplierCertificate & {
    corporationId: string;
    corporationName: string;
    status: 'expired' | 'expiringSoon' | 'valid';
    days: number;
}


export default function CertificateAuditPage() {
  const { i18n, language } = useI18n();
  const router = useRouter();
  const [sorting, setSorting] = React.useState<SortingState>([{ id: 'days', desc: false }]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [allCertificates, setAllCertificates] = React.useState<EnrichedCertificate[]>([]);
  const locale = language === 'de' ? de : enUS;

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    const corpData = await getAllCorporations();
    const flatCertificates = corpData.flatMap(corp => {
        return (corp.certificates || [])
            .filter(cert => cert.status === 'active') // Only include active certificates
            .map(cert => {
                const { status, days } = getCertificateStatus(cert.expiryDate);
                return {
                    ...cert,
                    corporationId: corp.id,
                    corporationName: corp.name,
                    status: status,
                    days: days
                }
            })
    });
    setAllCertificates(flatCertificates);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    fetchData();

    const handleFocus = () => fetchData();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchData]);


  const columns: ColumnDef<EnrichedCertificate>[] = React.useMemo(() => [
    {
        accessorKey: 'corporationName',
        header: ({ column }) => <SortableHeader column={column}>Lieferant</SortableHeader>,
        cell: ({ row }) => <div className="font-medium">{row.original.corporationName}</div>
    },
    {
        accessorKey: 'type',
        header: ({ column }) => <SortableHeader column={column}>Zertifikatstyp</SortableHeader>,
    },
     {
        accessorKey: 'expiryDate',
        header: ({ column }) => <SortableHeader column={column}>Gültigkeitsdatum</SortableHeader>,
        cell: ({ row }) => format(new Date(row.original.expiryDate), 'P', { locale })
    },
    {
        id: 'days',
        accessorKey: 'days',
        header: ({ column }) => <SortableHeader column={column}>Tage bis Ablauf</SortableHeader>,
        cell: ({ row }) => {
            const { status, days } = row.original;
            if (status === 'expired') {
                return <span className="text-destructive font-semibold">Seit {days} Tagen abgelaufen</span>
            }
            if (status === 'expiringSoon') {
                return <span className="text-amber-600 font-semibold">Läuft in {days} Tagen ab</span>
            }
            return <span>{days}</span>
        }
    },
    {
        id: 'status',
        accessorKey: 'status',
        header: ({ column }) => <SortableHeader column={column}>Status</SortableHeader>,
        cell: ({ row }) => {
            const { status } = row.original;
             const statusMap: { [key: string]: { text: string; icon: React.ElementType } } = {
                'expired': { text: 'Abgelaufen', icon: AlertTriangle },
                'expiringSoon': { text: 'Läuft bald ab', icon: AlertTriangle },
                'valid': { text: 'Gültig', icon: CheckCircle },
            };
            const { text, icon: Icon } = statusMap[status] || { text: 'Unbekannt', icon: AlertTriangle };
            return (
                <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    <span>{text}</span>
                </div>
            )
        }
    }
  ], [i18n, locale]);
  
   const table = useReactTable({
    data: allCertificates,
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
  
  const handleRowClick = (corporationId: string) => {
    router.push(`/dashboard/service-providers/${corporationId}`);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <h1 className="text-xl font-semibold">Zertifikats-Audit</h1>
        </div>
        <Button variant="outline" asChild>
            <Link href="/dashboard/certificate-audit/print" target="_blank">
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
                    <CardTitle>Zertifikatsübersicht</CardTitle>
                    <CardDescription>
                        Eine Liste aller aktiven Zertifikate von allen Lieferanten, sortiert nach Ablaufdatum.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center py-4">
                        <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Suche nach Lieferant, Typ..."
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
                                <TableRow
                                    key={row.id}
                                    className={cn("cursor-pointer hover:bg-accent/50",
                                        row.original.status === 'expired' && 'bg-destructive/10 text-destructive hover:bg-destructive/20',
                                        row.original.status === 'expiringSoon' && 'bg-amber-500/10 text-amber-700 hover:bg-amber-500/20'
                                    )}
                                    onClick={() => handleRowClick(row.original.corporationId)}
                                >
                                    {row.getVisibleCells().map(cell => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                Keine Zertifikate gefunden.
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
  )
}
