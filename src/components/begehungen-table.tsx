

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
import { ArrowUpDown, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Begehung } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import Link from 'next/link';
import { DeleteBegehungButton } from './delete-begehung-button';
import { useRefresh } from '@/hooks/use-refresh';

export function BegehungenTable({ begehungen }: { begehungen: Begehung[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'date', desc: true }
  ]);
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { triggerRefresh } = useRefresh();

  const columns: ColumnDef<Begehung>[] = React.useMemo(() => [
    {
      accessorKey: 'title',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Titel
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Datum
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => format(new Date(row.original.date), 'P', { locale })
    },
    {
      accessorKey: 'inspectorName',
      header: 'Prüfer',
    },
    {
        id: 'actions',
        header: () => <div className="text-right">Aktionen</div>,
        cell: ({ row }) => {
            const begehung = row.original;
            return (
                <div className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                         <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                             <Link href={`/dashboard/begehungen/${begehung.id}/edit`}>
                                <Pencil className="h-4 w-4" />
                             </Link>
                         </Button>
                         <DeleteBegehungButton begehungId={begehung.id} onActionSuccess={triggerRefresh} />
                    </div>
                </div>
            )
        }
      },
  ], [i18n, locale, triggerRefresh]);

  const table = useReactTable({
    data: begehungen,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/begehungen/${id}`);
  };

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
                  Keine Begehungen gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
