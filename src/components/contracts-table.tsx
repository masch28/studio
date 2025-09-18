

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
import { ArrowUpDown, Pencil, Search } from 'lucide-react';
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

export function ContractsTable({ contracts, onActionSuccess }: { contracts: ServiceContract[], onActionSuccess?: () => void }) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { hasPermission } = usePermissions();

  const columns: ColumnDef<ServiceContract>[] = React.useMemo(() => {
    const cols: ColumnDef<ServiceContract>[] = [
    {
      accessorKey: 'contractId',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          {i18n.contractId}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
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
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          {i18n.serviceProvider}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
        accessorKey: 'startDate',
        header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
                {i18n.startDate}
                <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => format(new Date(row.original.startDate), 'PPP', { locale })
    },
    {
        accessorKey: 'endDate',
        header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
                {i18n.endDate}
                <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        ),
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
                        {format(nextRenewalDate, 'PPP', { locale })}
                        <div className="text-xs text-muted-foreground">({i18n.autoRenews})</div>
                    </div>
                );
            }
            if (contract.endDate) {
                const isExpired = isPast(new Date(contract.endDate));
                const isExpiringSoon = !isExpired && differenceInDays(new Date(contract.endDate), new Date()) < 120;
                
                let text = format(new Date(contract.endDate), 'PPP', { locale });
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
            return 'N/A';
        }
    },
    {
      accessorKey: 'cost',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
            {i18n.cost}
            <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
       cell: ({ row }) => {
        const amount = parseFloat(row.getValue('cost'))
        const formatted = new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
            style: 'currency',
            currency: 'EUR',
        }).format(amount)
        return <div className="font-medium">{formatted}</div>
       }
    },
    {
        accessorKey: 'gauges',
        header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
                {i18n.associatedGauges}
                <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => {
            const gauges = row.original.gauges || [];
            return gauges.length;
        },
        sortingFn: (rowA, rowB, columnId) => {
            const numA = rowA.original.gauges?.length ?? 0;
            const numB = rowB.original.gauges?.length ?? 0;
            return numA - numB;
        },
    },
  ];
  if (hasPermission('canManageContracts')) {
      cols.push({
        id: 'actions',
        header: () => <div className="text-right">{i18n.actions}</div>,
        cell: ({ row }) => {
            const contract = row.original;
            return (
                <div className="text-right" onClick={(e) => e.stopPropagation()} onMouseEnter={(e) => e.currentTarget.closest('tr')?.classList.remove('hover:bg-accent/50')} onMouseLeave={(e) => e.currentTarget.closest('tr')?.classList.add('hover:bg-accent/50')}>
                    <div className="flex items-center justify-end gap-2">
                         <EditContractButton contract={contract} onContractUpdate={onActionSuccess} isIcon />
                         <DeleteContractButton contractId={contract.id} onActionSuccess={onActionSuccess} isIcon />
                    </div>
                </div>
            )
        }
      });
  }

  return cols;
}, [i18n, locale, hasPermission, onActionSuccess, language]);

  const table = useReactTable({
    data: contracts,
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
            className="pl-10"
          />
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
                            <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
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
  );
}
