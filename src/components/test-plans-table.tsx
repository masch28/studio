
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
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { TestPlan } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';

export function TestPlansTable({ testPlans }: { testPlans: TestPlan[] }) {
  const { i18n } = useI18n();
  const router = useRouter();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  
  const columns: ColumnDef<TestPlan>[] = React.useMemo(() => [
    {
      accessorKey: 'planId',
      header: 'Plan ID',
      cell: ({ row }) => <div className="font-mono">{row.original.planId}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Name',
    },
    {
        accessorKey: 'description',
        header: 'Beschreibung',
        cell: ({ row }) => <div className="truncate max-w-xs">{row.original.description}</div>,
    },
    {
        accessorKey: 'interval',
        header: 'Intervall',
        cell: ({ row }) => <Badge variant="secondary">{row.original.interval}</Badge>
    },
    {
        accessorKey: 'requiredGaugeTypes',
        header: 'Benötigte Typen',
        cell: ({ row }) => row.original.requiredGaugeTypes.length,
    },
    {
        accessorKey: 'responsible.name',
        header: 'Verantwortlicher',
    },
  ], [i18n]);

  const table = useReactTable({
    data: testPlans,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  
  if (testPlans.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center border-2 border-dashed rounded-lg p-8">
            <h2 className="text-xl font-semibold text-muted-foreground">Noch keine Prüfpläne</h2>
            <p className="mt-2 text-sm text-muted-foreground">Legen Sie Ihren ersten Prüfplan an, um wiederkehrende Prüfungen zu standardisieren.</p>
        </div>
      )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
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
                className="cursor-pointer"
                // onClick={() => router.push(`/dashboard/test-plans/${row.original.id}`)}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                Keine Ergebnisse.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
