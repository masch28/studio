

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
  type PaginationState,
} from '@tanstack/react-table';
import { ArrowUpDown, Pencil, Search, ArrowUp, ArrowDown, MoreHorizontal, X, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { format, addYears, differenceInDays, isPast } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ServiceContract } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { DeleteContractButton } from './delete-contract-button';
import { usePermissions } from '@/hooks/use-permissions';
import { EditContractButton } from './edit-contract-button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const SortableHeader = ({ column, children }: { column: any, children: React.ReactNode }) => {
    const isSorted = column.getIsSorted();
    return (
        <Button variant="ghost" onClick={() => column.toggleSorting(isSorted === 'asc')}>
            {children}
            {isSorted === 'asc' && <ArrowUp className="ml-2 h-4 w-4" />}
            {isSorted === 'desc' && <ArrowDown className="ml-2 h-4 w-4" />}
        </Button>
    )
}

const CONTRACTS_TABLE_PAGESIZE_KEY = 'contracts-table-page-size';


export function ContractsTable({ contracts, onActionSuccess }: { contracts: ServiceContract[], onActionSuccess?: () => void }) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { hasPermission } = usePermissions();
  const [pagination, setPagination] = React.useState<PaginationState>(() => {
    const savedPageSize = typeof window !== 'undefined'
      ? localStorage.getItem(CONTRACTS_TABLE_PAGESIZE_KEY)
      : '10';
    return {
      pageIndex: 0,
      pageSize: savedPageSize ? parseInt(savedPageSize, 10) : 10,
    };
  });

  const columns: ColumnDef<ServiceContract>[] = React.useMemo(() => {
    const cols: ColumnDef<ServiceContract>[] = [
    {
      accessorKey: 'contractId',
      header: ({ column }) => <SortableHeader column={column}>{i18n.contractId}</SortableHeader>,
       cell: ({ row }) => {
        const contract = row.original;
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                         <div className="font-medium">{contract.contractId}</div>
                    </TooltipTrigger>
                    {contract.notes && (
                        <TooltipContent>
                            <p className="max-w-xs whitespace-pre-wrap">{contract.notes}</p>
                        </TooltipContent>
                    )}
                </Tooltip>
            </TooltipProvider>
        )
       },
    },
    {
      accessorKey: 'serviceProvider.name',
      header: ({ column }) => <SortableHeader column={column}>{i18n.serviceProvider}</SortableHeader>,
    },
    {
        accessorKey: 'startDate',
        header: ({ column }) => <SortableHeader column={column}>{i18n.startDate}</SortableHeader>,
        cell: ({ row }) => {
            const date = row.original.startDate ? format(new Date(row.original.startDate), 'P', { locale }) : 'N/A';
            return <div>{date}</div>
        }
    },
    {
        accessorKey: 'endDate',
        header: ({ column }) => <SortableHeader column={column}>{i18n.endDate}</SortableHeader>,
        cell: ({ row }) => {
            const contract = row.original;
            if (contract.autoRenews) {
                const now = new Date();
                const startDate = new Date(contract.startDate);
                let nextRenewalDate = new Date(startDate);

                while (nextRenewalDate < now) {
                  nextRenewalDate = addYears(nextRenewalDate, 1);
                }
                
                return (
                    <div>
                        {format(nextRenewalDate, 'P', { locale })}
                        <div className="text-xs text-muted-foreground">({i18n.autoRenews})</div>
                    </div>
                );
            }
            if (contract.endDate) {
                const isExpired = isPast(new Date(contract.endDate));
                const isExpiringSoon = !isExpired && differenceInDays(new Date(contract.endDate), new Date()) < 120;
                
                let text = format(new Date(contract.endDate), 'P', { locale });
                let subtext = '';

                if (isExpired) {
                    subtext = `(${i18n.expired})`;
                } else if (isExpiringSoon) {
                    subtext = `(${i18n.expiresSoon})`;
                }

                return (
                    <div className={cn(isExpiringSoon && "text-amber-600 dark:text-amber-400 font-semibold", isExpired && "text-destructive font-semibold")}>
                        {text}
                        {subtext && <div className="text-xs font-normal">{subtext}</div>}
                    </div>
                );
            }
            return <div>N/A</div>;
        }
    },
    {
      accessorKey: 'cost',
      header: ({ column }) => <div className="text-right w-full"><SortableHeader column={column}>{i18n.cost}</SortableHeader></div>,
       cell: ({ row }) => {
        const amount = parseFloat(row.getValue('cost'))
        const formatted = new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
            style: 'currency',
            currency: 'EUR',
        }).format(amount)
        return <div className="text-right font-medium">{formatted}</div>
       }
    },
  ];
  if (hasPermission('canManageContracts')) {
      cols.push({
        id: 'actions',
        header: () => <div className="text-right">{i18n.actions}</div>,
        cell: ({ row }) => {
            const contract = row.original;
            return (
                <div className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für Vertrag ${contract.contractId}`}>
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <EditContractButton contract={contract} onContractUpdate={onActionSuccess} asMenuItem />
                            <DeleteContractButton contractId={contract.id} onActionSuccess={onActionSuccess} asMenuItem />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )
        }
      });
  }

  return cols;
}, [i18n, locale, hasPermission, onActionSuccess, language, router]);

  const table = useReactTable({
    data: contracts,
    columns,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      globalFilter,
      pagination,
    },
  });
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/contracts/${id}`);
  };

  return (
    <div className="w-full">
      <div className="flex items-center py-4">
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
              table.getRowModel().rows.map((row) => {
                const contract = row.original;
                const isExpired = !contract.autoRenews && contract.endDate && isPast(new Date(contract.endDate));
                const isExpiringSoon = !isExpired && !contract.autoRenews && contract.endDate && differenceInDays(new Date(contract.endDate), new Date()) < 120;
                return (
                  <TooltipProvider key={row.id}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <TableRow
                          data-state={row.getIsSelected() && 'selected'}
                          onClick={() => handleRowClick(row.original.id)}
                          className={cn("cursor-pointer hover:bg-accent/50", 
                            isExpiringSoon && "bg-amber-500/10 hover:bg-amber-500/20",
                            isExpired && "bg-destructive/10 hover:bg-destructive/20"
                          )}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id} className="align-top">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                          ))}
                        </TableRow>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Details</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )
              })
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
          {i18n.showingContracts
            .replace('{filteredCount}', String(table.getFilteredRowModel().rows.length))
            .replace('{totalCount}', String(table.getCoreRowModel().rows.length))}
        </div>
        <div className="flex items-center space-x-6 lg:space-x-8">
            <div className="flex items-center space-x-2">
                <p className="text-sm font-medium">Zeilen pro Seite</p>
                <Select
                    value={`${table.getState().pagination.pageSize}`}
                    onValueChange={(value) => {
                    localStorage.setItem(CONTRACTS_TABLE_PAGESIZE_KEY, value);
                    table.setPageSize(Number(value))
                    }}
                >
                    <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue placeholder={table.getState().pagination.pageSize} />
                    </SelectTrigger>
                    <SelectContent side="top">
                    {[10, 20, 50, contracts.length].map((pageSize) => (
                        <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize === contracts.length ? "Alle" : pageSize}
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
  );
}
