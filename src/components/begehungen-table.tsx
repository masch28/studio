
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
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Begehung } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { MoreHorizontal, FileText, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const SortableHeader = ({ column, children }: { column: any, children: React.ReactNode }) => {
    const isSorted = column.getIsSorted();
    return (
        <Button variant="ghost" onClick={() => column.toggleSorting(isSorted === 'asc')}>
            {children}
            {isSorted === 'asc' ? <ArrowUp className="ml-2 h-4 w-4" /> : isSorted === 'desc' ? <ArrowDown className="ml-2 h-4 w-4" /> : null}
        </Button>
    )
}

export function BegehungenTable({ begehungen }: { begehungen: Begehung[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([
      { id: 'date', desc: true }
  ]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const columns: ColumnDef<Begehung>[] = React.useMemo(() => [
    {
      accessorKey: 'title',
      header: 'Titel',
    },
    {
      accessorKey: 'date',
      header: ({ column }) => <SortableHeader column={column}>Datum</SortableHeader>,
      cell: ({ row }) => format(new Date(row.original.date), 'P', { locale }),
    },
    {
        accessorKey: 'inspectorName',
        header: 'Inspektor',
    },
    {
        id: 'actions',
        cell: ({ row }) => {
            const begehung = row.original;
            return (
                <div className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für Begehung ${begehung.title}`}>
                                <span className="sr-only">Menü öffnen</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                            <DropdownMenuItem onSelect={() => handleRowClick(begehung.id)}>
                                <FileText className="mr-2 h-4 w-4" />
                                Details anzeigen
                            </DropdownMenuItem>
                             <DropdownMenuItem className="text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Löschen
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )
        }
    }
  ], [i18n, locale, router]);

  const table = useReactTable({
    data: begehungen,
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
    router.push(`/dashboard/begehungen/${id}`);
  };

  return (
    <div className="w-full">
        {/* Placeholder for search/filter controls if needed in future */}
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
                                    className="cursor-pointer hover:bg-accent/50"
                                    onClick={() => handleRowClick(row.original.id)}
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
