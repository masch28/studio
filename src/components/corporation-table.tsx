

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
} from '@tanstack/react-table';
import { ArrowUpDown, Search, MoreHorizontal, X, Hash, AlertTriangle, Filter, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Corporation, CorporationStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { DeleteServiceProviderButton } from './delete-service-provider-button';
import { EditServiceProviderButton } from './edit-service-provider-button';
import { useRefresh } from '@/hooks/use-refresh';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuCheckboxItem } from './ui/dropdown-menu';
import { Badge } from './ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { getCertificateStatus } from '@/lib/utils';


export function CorporationTable({ corporations }: { corporations: Corporation[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'name', desc: false },
  ]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const router = useRouter();
  const { i18n } = useI18n();
  const { hasPermission } = usePermissions();
  const { triggerRefresh } = useRefresh();
  
  const columns: ColumnDef<Corporation>[] = React.useMemo(() => {
    const cols: ColumnDef<Corporation>[] = [
        {
          id: 'name',
          accessorFn: row => `${row.name} ${row.vendorNumber || ''}`,
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
              {i18n.name}
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          ),
          cell: ({ row }) => (
            <div className="flex items-center gap-2">
              {row.original.evaluationStatusForCurrentYear === 'Pending' && !row.original.isExcludedFromEvaluation && (
                  <TooltipProvider>
                      <Tooltip>
                          <TooltipTrigger>
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Bewertung für das letzte Jahr steht aus.</p>
                          </TooltipContent>
                      </Tooltip>
                  </TooltipProvider>
              )}
              <div>
                <div className="font-medium">{row.original.name}</div>
                {row.original.vendorNumber && (
                  <div className="text-xs text-muted-foreground font-mono">{row.original.vendorNumber}</div>
                )}
              </div>
            </div>
          ),
        },
        {
          accessorKey: 'type',
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
              {i18n.type}
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          ),
           cell: ({ row }) => {
            const type = row.original.type;
            if (!type) return 'N/A';
            const translatedType = i18n[type.toLowerCase() as keyof typeof i18n] || type;
            return <Badge variant="outline">{translatedType}</Badge>;
          }
        },
        {
          accessorKey: 'status',
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
              {i18n.status}
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          ),
          cell: ({ row }) => {
            const status = row.original.status;
            const variant = status === 'Active' ? 'secondary' : status === 'Inactive' ? 'outline' : 'default';
            const translatedStatus = i18n[status.toLowerCase() as keyof typeof i18n] || status;
            return <Badge variant={variant as any}>{translatedStatus}</Badge>;
          }
        },
        {
          id: 'certificateStatus',
          header: 'Zertifikatsstatus',
          accessorFn: (row) => {
            const certs = row.certificates || [];
            const activeCerts = certs.filter(c => c.status === 'active');
            if (activeCerts.length === 0) return 'no_certs';

            if (activeCerts.some(c => getCertificateStatus(c.expiryDate).status === 'expired')) return 'expired';
            if (activeCerts.some(c => getCertificateStatus(c.expiryDate).status === 'expiringSoon')) return 'expiringSoon';
            return 'valid';
          },
          cell: ({ row }) => {
            const status = row.getValue('certificateStatus') as string;
            const statusMap: { [key: string]: { text: string; className: string } } = {
                'expired': { text: 'Abgelaufen', className: 'text-destructive' },
                'expiringSoon': { text: 'Läuft bald ab', className: 'text-amber-600' },
                'valid': { text: 'Gültig', className: 'text-green-600' },
                'no_certs': { text: 'Keine', className: 'text-muted-foreground' },
            };
            const { text, className } = statusMap[status] || { text: 'Unbekannt', className: ''};
            return <span className={cn('font-medium', className)}>{text}</span>
          },
          filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
          }
        },
    ];

    if (hasPermission('canManageServiceProviders')) {
        cols.push({
            id: 'actions',
            header: () => <div className="text-right">{i18n.actions}</div>,
            cell: ({ row }) => {
                const serviceProvider = row.original;
                return (
                    <div className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für ${serviceProvider.name}`}>
                                    <span className="sr-only">Menü öffnen</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <EditServiceProviderButton serviceProvider={serviceProvider} onActionSuccess={triggerRefresh} asMenuItem />
                                <DeleteServiceProviderButton serviceProviderId={serviceProvider.id} onActionSuccess={triggerRefresh} asMenuItem />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                )
            }
        });
    }

    return cols;
  }, [i18n, hasPermission, triggerRefresh]);

  const table = useReactTable({
    data: corporations,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      globalFilter,
      columnFilters,
    },
  });
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/service-providers/${id}`);
  };

  return (
    <>
      <div className="w-full">
        <div className="flex items-center py-4 gap-2">
              <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                  placeholder={i18n.searchAllColumns}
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
                    <Button variant="outline" className="ml-auto">
                        <Filter className="mr-2 h-4 w-4" />
                        Zertifikatsstatus
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuCheckboxItem
                        checked={!(table.getColumn('certificateStatus')?.getFilterValue() as string[])?.length}
                        onCheckedChange={() => table.getColumn('certificateStatus')?.setFilterValue(undefined)}
                    >
                        Alle
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem
                        checked={((table.getColumn('certificateStatus')?.getFilterValue() as string[]) ?? []).includes('valid')}
                        onCheckedChange={(checked) => {
                            const currentFilter = (table.getColumn('certificateStatus')?.getFilterValue() as string[] | undefined) || [];
                            const newFilter = checked ? [...currentFilter, 'valid'] : currentFilter.filter(s => s !== 'valid');
                            table.getColumn('certificateStatus')?.setFilterValue(newFilter.length ? newFilter : undefined);
                        }}
                    >
                        Gültig
                    </DropdownMenuCheckboxItem>
                     <DropdownMenuCheckboxItem
                        checked={((table.getColumn('certificateStatus')?.getFilterValue() as string[]) ?? []).includes('expiringSoon')}
                        onCheckedChange={(checked) => {
                            const currentFilter = (table.getColumn('certificateStatus')?.getFilterValue() as string[] | undefined) || [];
                            const newFilter = checked ? [...currentFilter, 'expiringSoon'] : currentFilter.filter(s => s !== 'expiringSoon');
                            table.getColumn('certificateStatus')?.setFilterValue(newFilter.length ? newFilter : undefined);
                        }}
                    >
                        Läuft bald ab
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        checked={((table.getColumn('certificateStatus')?.getFilterValue() as string[]) ?? []).includes('expired')}
                        onCheckedChange={(checked) => {
                            const currentFilter = (table.getColumn('certificateStatus')?.getFilterValue() as string[] | undefined) || [];
                            const newFilter = checked ? [...currentFilter, 'expired'] : currentFilter.filter(s => s !== 'expired');
                            table.getColumn('certificateStatus')?.setFilterValue(newFilter.length ? newFilter : undefined);
                        }}
                    >
                        Abgelaufen
                    </DropdownMenuCheckboxItem>
                     <DropdownMenuCheckboxItem
                        checked={((table.getColumn('certificateStatus')?.getFilterValue() as string[]) ?? []).includes('no_certs')}
                        onCheckedChange={(checked) => {
                            const currentFilter = (table.getColumn('certificateStatus')?.getFilterValue() as string[] | undefined) || [];
                            const newFilter = checked ? [...currentFilter, 'no_certs'] : currentFilter.filter(s => s !== 'no_certs');
                            table.getColumn('certificateStatus')?.setFilterValue(newFilter.length ? newFilter : undefined);
                        }}
                    >
                        Keine Zertifikate
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>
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
                          className={cn("cursor-pointer hover:bg-accent/50", row.original.status !== 'Active' && 'text-muted-foreground bg-muted/20')}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                          ))}
                        </TableRow>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Details anzeigen</p>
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
        <div className="flex items-center justify-between space-x-2 py-4">
            <div className="flex-1 text-sm text-muted-foreground">
              {i18n.showingServiceProviders.replace('{filteredCount}', String(table.getFilteredRowModel().rows.length)).replace('{totalCount}', String(table.getCoreRowModel().rows.length))}
            </div>
             <div className="flex items-center space-x-6 lg:space-x-8">
                <div className="flex items-center space-x-2">
                    <p className="text-sm font-medium">Zeilen pro Seite</p>
                    <Select
                        value={`${table.getState().pagination.pageSize}`}
                        onValueChange={(value) => {
                        table.setPageSize(Number(value))
                        }}
                    >
                        <SelectTrigger className="h-8 w-[70px]">
                        <SelectValue placeholder={table.getState().pagination.pageSize} />
                        </SelectTrigger>
                        <SelectContent side="top">
                        {[10, 20, 50, corporations.length].map((pageSize) => (
                            <SelectItem key={pageSize} value={`${pageSize}`}>
                            {pageSize === corporations.length ? "Alle" : pageSize}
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
    </>
  );
}
