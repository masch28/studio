

'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { ArrowUpDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { LogEntry } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

export function ActivityLogTable({ logs }: { logs: LogEntry[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'timestamp', desc: true }
  ]);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const columns: ColumnDef<LogEntry>[] = React.useMemo(() => [
    {
      accessorKey: 'timestamp',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          {i18n.timestamp}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const date = new Date(row.getValue('timestamp'));
        return <div>{format(date, 'P p', { locale })}</div>;
      },
    },
    {
      accessorKey: 'user',
      header: i18n.user,
    },
    {
      accessorKey: 'action',
      header: i18n.action,
    },
    {
      accessorKey: 'details',
      header: i18n.details,
    },
  ], [i18n, locale]);

  const table = useReactTable({
    data: logs,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  return (
    <div className="w-full">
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
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  {i18n.noLogEntries}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
           {i18n.showingGauges.replace('{filteredCount}', String(table.getFilteredRowModel().rows.length)).replace('{totalCount}', String(table.getCoreRowModel().rows.length))}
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
