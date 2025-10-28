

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
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  type PaginationState,
} from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { ArrowUp, ArrowDown, Search, MoreHorizontal, X, FileText, ChevronDown, Filter, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PlantSystem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { GaugeStatusBadge } from './gauge-status-badge';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuCheckboxItem } from './ui/dropdown-menu';
import { EditSystemButton } from './edit-system-button';
import { DeleteSystemButton } from './delete-system-button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const SortableHeader = ({ column, children, className }: { column: any, children: React.ReactNode, className?: string }) => {
    const isSorted = column.getIsSorted();
    return (
        <div className={cn("flex justify-start", className)}>
            <Button variant="ghost" onClick={() => column.toggleSorting(isSorted === 'asc')}>
                {children}
                {isSorted === 'asc' ? <ArrowUp className="ml-2 h-4 w-4" /> : isSorted === 'desc' ? <ArrowDown className="ml-2 h-4 w-4" /> : null}
            </Button>
        </div>
    )
}

const SYSTEMS_TABLE_PAGESIZE_KEY = 'systems-table-page-size';

export function SystemsTable({ systems, onActionSuccess }: { systems: PlantSystem[], onActionSuccess?: () => void }) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'type', desc: false },
    { id: 'internalId', desc: false },
  ]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
      'operator': false,
  });
    const [pagination, setPagination] = React.useState<PaginationState>(() => {
    const savedPageSize = typeof window !== 'undefined'
      ? localStorage.getItem(SYSTEMS_TABLE_PAGESIZE_KEY)
      : '10';
    return {
      pageIndex: 0,
      pageSize: savedPageSize ? parseInt(savedPageSize, 10) : 10,
    };
  });
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { hasPermission } = usePermissions();

  const columns: ColumnDef<PlantSystem>[] = React.useMemo(() => {
    const cols: ColumnDef<PlantSystem>[] = [
      {
        accessorKey: 'internalId',
        header: ({ column }) => <SortableHeader column={column}>ID</SortableHeader>,
      },
      {
        accessorKey: 'name',
        header: ({ column }) => <SortableHeader column={column}>Anlage</SortableHeader>,
      },
       {
        accessorKey: 'type',
        header: ({ column }) => <SortableHeader column={column}>Anlagentyp</SortableHeader>,
      },
      {
        accessorKey: 'location',
        header: ({ column }) => <SortableHeader column={column}>Standort</SortableHeader>,
      },
      {
        accessorKey: 'operator',
        header: ({ column }) => <SortableHeader column={column}>Betreiber</SortableHeader>,
      },
      {
        accessorKey: 'status',
        header: ({ column }) => <SortableHeader column={column}>Status</SortableHeader>,
        cell: ({ row }) => <GaugeStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'lastInspectionDate',
        header: ({ column }) => <SortableHeader column={column} className="justify-end">Letzte Prüfung</SortableHeader>,
        cell: ({ row }) => <div className="text-right">{format(new Date(row.original.lastInspectionDate), 'P', { locale })}</div>,
      },
      {
        accessorKey: 'nextInspectionDate',
        header: ({ column }) => <SortableHeader column={column} className="justify-end">Nächste Prüfung</SortableHeader>,
        cell: ({ row }) => <div className="text-right">{format(new Date(row.original.nextInspectionDate), 'P', { locale })}</div>,
      },
      {
        accessorKey: 'responsible.name',
        header: ({ column }) => <SortableHeader column={column}>Verantwortlicher</SortableHeader>,
      },
      {
        id: 'actions',
        cell: ({ row }) => {
            const system = row.original;
            return (
              <div className="text-right" onClick={(e) => { e.stopPropagation(); }}>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für ${system.name}`}>
                            <span className="sr-only">Menü öffnen</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                        <DropdownMenuItem onSelect={() => router.push(`/dashboard/systems/${system.id}`)}>
                            <FileText className="mr-2 h-4 w-4" />
                            Details anzeigen
                        </DropdownMenuItem>
                        {hasPermission('canCreateEditGauges') && (
                        <>
                            <DropdownMenuSeparator />
                            <EditSystemButton system={system} onSystemUpdate={onActionSuccess} asMenuItem />
                            <DeleteSystemButton systemId={system.id} redirectOnDelete={false} onSuccess={onActionSuccess} asMenuItem />
                        </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )
        },
      }
    ];
    return cols;
  }, [i18n, locale, hasPermission, onActionSuccess, language, router]);

  const table = useReactTable({
    data: systems,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      globalFilter,
      columnFilters,
      columnVisibility,
      pagination,
    },
  });

  if (systems.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center border-2 border-dashed rounded-lg p-8">
            <h2 className="text-xl font-semibold text-muted-foreground">Keine Anlagen erfasst</h2>
            <p className="mt-2 text-sm text-muted-foreground">Legen Sie Ihre erste Anlage an, um sie hier zu verwalten.</p>
        </div>
      )
  }

  return (
    <div className="w-full">
        <div className="flex items-center py-4 gap-2">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Anlagen durchsuchen..."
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
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                        Spalten <ChevronDown className="ml-2 h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {table.getAllColumns().filter(c => c.getCanHide()).map(column => (
                        <DropdownMenuCheckboxItem
                            key={column.id}
                            className="capitalize"
                            checked={column.getIsVisible()}
                            onCheckedChange={(value) => column.toggleVisibility(!!value)}
                        >
                            {column.id === 'responsible.name' ? 'Verantwortlicher' : 
                             column.id === 'lastInspectionDate' ? 'Letzte Prüfung' : 
                             column.id}
                        </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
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
                    {table.getRowModel().rows.map(row => (
                      <TooltipProvider key={row.id}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <TableRow 
                              className="cursor-pointer hover:bg-accent/50" 
                              onClick={() => router.push(`/dashboard/systems/${row.original.id}`)}
                            >
                                {row.getVisibleCells().map(cell => (
                                    <TableCell key={cell.id}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                           </TooltipTrigger>
                           <TooltipContent>
                             <p>Details</p>
                           </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ))}
                </TableBody>
            </Table>
        </div>
        <div className="flex items-center justify-between space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
                {table.getFilteredRowModel().rows.length} von {table.getCoreRowModel().rows.length} Zeile(n) angezeigt.
            </div>
            <div className="flex items-center space-x-6 lg:space-x-8">
                <div className="flex items-center space-x-2">
                    <p className="text-sm font-medium">Zeilen pro Seite</p>
                    <Select
                        value={`${table.getState().pagination.pageSize}`}
                        onValueChange={(value) => {
                           localStorage.setItem(SYSTEMS_TABLE_PAGESIZE_KEY, value);
                           table.setPageSize(Number(value));
                        }}
                    >
                        <SelectTrigger className="h-8 w-[70px]">
                        <SelectValue placeholder={table.getState().pagination.pageSize} />
                        </SelectTrigger>
                        <SelectContent side="top">
                        {[10, 20, 30, 40, 50, systems.length].map((pageSize) => (
                            <SelectItem key={pageSize} value={`${pageSize}`}>
                            {pageSize === systems.length ? "Alle" : pageSize}
                            </SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
                 <div className="flex items-center space-x-2">
                    <div className="flex w-[100px] items-center justify-center text-sm font-medium">
                        Seite {table.getState().pagination.pageIndex + 1} von{" "}
                        {table.getPageCount()}
                    </div>
                    <Button
                        variant="outline"
                        className="hidden h-8 w-8 p-0 lg:flex"
                        onClick={() => table.setPageIndex(0)}
                        disabled={!table.getCanPreviousPage()}
                        >
                        <span className="sr-only">Go to first page</span>
                        <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                        >
                        <span className="sr-only">Go to previous page</span>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => table.nextPage()}
                        disabled={!table.getCanNextPage()}
                        >
                        <span className="sr-only">Go to next page</span>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                     <Button
                        variant="outline"
                        className="hidden h-8 w-8 p-0 lg:flex"
                        onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                        disabled={!table.getCanNextPage()}
                        >
                        <span className="sr-only">Go to last page</span>
                        <ChevronsRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    </div>
  )
}
