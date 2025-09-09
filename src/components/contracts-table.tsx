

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
import { ArrowUpDown, Search } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ServiceContract } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

export function ContractsTable({ contracts }: { contracts: ServiceContract[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const columns: ColumnDef<ServiceContract>[] = React.useMemo(() => [
    {
      accessorKey: 'contractId',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Contract ID
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
      accessorKey: 'serviceProvider',
      header: 'Service Provider',
      cell: ({ row }) => row.original.serviceProvider?.name ?? 'N/A'
    },
    {
        accessorKey: 'startDate',
        header: 'Start Date',
        cell: ({ row }) => format(new Date(row.original.startDate), 'PPP', { locale })
    },
    {
        accessorKey: 'endDate',
        header: 'End Date',
        cell: ({ row }) => row.original.endDate ? format(new Date(row.original.endDate), 'PPP', { locale }) : 'N/A'
    },
    {
      accessorKey: 'cost',
      header: 'Cost',
       cell: ({ row }) => {
        const amount = parseFloat(row.getValue('cost'))
        const formatted = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(amount)
        return <div className="font-medium">{formatted}</div>
       }
    },
    {
        accessorKey: 'gauges',
        header: 'Associated Gauges',
        cell: ({ row }) => {
            const gauges = row.original.gauges || [];
            return gauges.length;
        }
    },
  ], [i18n, locale]);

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
    <>
      <div className="w-full">
        <div className="flex items-center py-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={'Search all columns...'}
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
                table.getRowModel().rows.map((row) => (
                  <TableRow 
                    key={row.id} 
                    data-state={row.getIsSelected() && 'selected'}
                    onClick={() => handleRowClick(row.original.id)}
                    className={cn("cursor-pointer hover:bg-accent/50")}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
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
    </>
  );
}
