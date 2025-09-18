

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
import { ArrowUpDown, Pencil, Search, ArrowUp, ArrowDown } from 'lucide-react';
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
      header: ({ column }) => <div className="text-right w-full pr-4"><SortableHeader column={column}>{i18n.cost}</SortableHeader></div>,
       cell: ({ row }) => {
        const amount = parseFloat(row.getValue('cost'))
        const formatted = new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
            style: 'currency',
            currency: 'EUR',
        }).format(amount)
        return <div className="text-right font-medium">{formatted}</div>
       }
    },
    {
        accessorKey: 'gauges',
        header: ({ column }) => <div className="flex justify-center w-full"><SortableHeader column={column}>{i18n.associatedGauges}</SortableHeader></div>,
        cell: ({ row }) => {
            const gauges = row.original.gauges || [];
            const hasGauges = gauges.length > 0;
            return (
                 <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>
                            <div className='text-center w-full'>{gauges.length}</div>
                        </TooltipTrigger>
                        <TooltipContent>
                           {hasGauges ? (
                                <ul className="list-disc pl-4 space-y-1">
                                    {gauges.map(g => (
                                        <li key={g.id}>{g.name}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p>No gauges associated.</p>
                            )}
                        </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
            )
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
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {i18n.showingContracts
            .replace('{filteredCount}', String(table.getFilteredRowModel().rows.length))
            .replace('{totalCount}', String(table.getCoreRowModel().rows.length))}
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
