

'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUp, ArrowDown, Search, X, MoreHorizontal, FileText, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Audit } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { Badge } from './ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { deleteAuditAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useRefresh } from '@/hooks/use-refresh';

const SortableHeader = ({ column, children }: { column: any, children: React.ReactNode }) => {
    const isSorted = column.getIsSorted();
    return (
        <Button variant="ghost" onClick={() => column.toggleSorting(isSorted === 'asc')}>
            {children}
            {isSorted === 'asc' ? <ArrowUp className="ml-2 h-4 w-4" /> : isSorted === 'desc' ? <ArrowDown className="ml-2 h-4 w-4" /> : null}
        </Button>
    )
}

export function AuditsTable({ audits, onEdit }: { audits: Audit[], onEdit: (audit: Audit) => void; }) {
  const [sorting, setSorting] = React.useState<SortingState>([
      { id: 'dueDate', desc: true }
  ]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { hasPermission } = usePermissions();
  const { toast } = useToast();
  const { triggerRefresh } = useRefresh();

  const handleDelete = async (auditId: string) => {
    const result = await deleteAuditAction(auditId);
    if (result.success) {
      toast({ title: 'Prüfung gelöscht', description: 'Die Prüfung wurde erfolgreich entfernt.' });
      triggerRefresh();
    } else {
      toast({ variant: 'destructive', title: 'Fehler', description: result.message });
    }
  };

  const columns: ColumnDef<Audit>[] = React.useMemo(() => {
    const cols: ColumnDef<Audit>[] = [
    {
      accessorKey: 'auditId',
      header: ({ column }) => <SortableHeader column={column}>Prüf-ID</SortableHeader>,
      cell: ({ row }) => <div className="font-mono">{row.original.auditId}</div>,
    },
    {
        accessorKey: 'gauge.name',
        header: ({ column }) => <SortableHeader column={column}>Prüfmittel</SortableHeader>,
        cell: ({ row }) => (
            <div>
                <div className="font-medium">{row.original.gauge?.name || 'N/A'}</div>
                <div className="text-xs text-muted-foreground">{row.original.gauge?.itemNumber}</div>
            </div>
        ),
    },
    {
      accessorKey: 'dueDate',
      header: ({ column }) => <SortableHeader column={column}>Fälligkeit / Intervall</SortableHeader>,
      cell: ({ row }) => {
        const { dueDate, interval } = row.original;
        if (dueDate) {
            return format(new Date(dueDate), 'PPP', { locale });
        }
        if (interval) {
            return <span className="font-medium italic">{interval}</span>
        }
        return 'N/A';
      },
    },
    {
      accessorKey: 'category',
      header: ({ column }) => <SortableHeader column={column}>Kategorie</SortableHeader>,
       cell: ({ row }) => {
        const cat = row.original.category;
        const catKey = cat.toLowerCase().replace(/\s+/g, '').replace('-', '') as keyof typeof i18n;
        return i18n[catKey] || cat;
       }
    },
    {
        accessorKey: 'department',
        header: ({ column }) => <SortableHeader column={column}>Abteilung</SortableHeader>,
        cell: ({ row }) => row.original.department || 'N/A'
    },
    {
      accessorKey: 'product',
      header: ({ column }) => <SortableHeader column={column}>Produkt / Kunde</SortableHeader>,
       cell: ({ row }) => {
        const audit = row.original;
        return (
            <div>
                {audit.product && <div className="font-medium">{audit.product}</div>}
                {audit.customer && <div className="text-xs text-muted-foreground">{audit.customer.name}</div>}
                {!audit.product && !audit.customer && 'N/A'}
            </div>
        )
       }
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <SortableHeader column={column}>Status</SortableHeader>,
      cell: ({ row }) => {
        const status = row.original.status;
        const variant = status === 'Completed' ? 'secondary' : status === 'Overdue' ? 'destructive' : 'default';
        return <Badge variant={variant}>{status}</Badge>
      }
    },
    {
      accessorKey: 'responsible.name',
      header: ({ column }) => <SortableHeader column={column}>Verantwortlicher</SortableHeader>,
    },
    {
      id: 'actions',
      header: () => <div className="text-right">Aktionen</div>,
      cell: ({ row }) => {
          const audit = row.original;
          return (
              <div className="text-right" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für Prüfung ${audit.id}`}>
                            <span className="sr-only">Menü öffnen</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                        <DropdownMenuItem onSelect={() => handleRowClick(audit.id)}>
                            <FileText className="mr-2 h-4 w-4" />
                            Details anzeigen
                        </DropdownMenuItem>
                        {hasPermission('canCreateEditGauges') && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={() => onEdit(audit)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Prüfung bearbeiten
                                </DropdownMenuItem>
                                <DropdownMenuItem className="text-destructive focus:bg-destructive/10" onSelect={() => handleDelete(audit.id)}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Prüfung löschen
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                  </DropdownMenu>
              </div>
          )
      }
    },
  ];

  return cols;
}, [i18n, locale, hasPermission, onEdit, handleDelete]);

  const table = useReactTable({
    data: audits,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      globalFilter,
    },
  });
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/audits/${id}`);
  };

  return (
    <>
      <div className="w-full">
        <div className="flex items-center py-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={'Prüfungen durchsuchen...'}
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
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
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
                          data-state={row.getIsSelected() && 'selected'}
                          onClick={() => handleRowClick(row.original.id)}
                          className={cn("cursor-pointer hover:bg-accent/50")}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                          ))}
                        </TableRow>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Details</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    {i18n.noResults}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-end space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
                {table.getFilteredRowModel().rows.length} von{' '}
                {table.getCoreRowModel().rows.length} Zeile(n).
            </div>
            <div className="flex items-center space-x-2">
                <p className="text-sm font-medium">
                {i18n.pageOf
                    .replace('{currentPage}', String(table.getState().pagination.pageIndex + 1))
                    .replace('{pageCount}', String(table.getPageCount()))}
                </p>
                <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                >
                {i18n.previous}
                </Button>
                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                {i18n.next}
                </Button>
            </div>
        </div>
      </div>
    </>
  );
}
