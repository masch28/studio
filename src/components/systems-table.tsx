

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
import { ArrowUpDown, MoreHorizontal, X, Search, FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PlantSystem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { GaugeStatusBadge } from './gauge-status-badge';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';
import { EditSystemButton } from './edit-system-button';
import { DeleteSystemButton } from './delete-system-button';

export function SystemsTable({ systems, onActionSuccess }: { systems: PlantSystem[], onActionSuccess?: () => void }) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'name', desc: false },
  ]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { hasPermission } = usePermissions();

  const columns: ColumnDef<PlantSystem>[] = React.useMemo(() => {
    const cols: ColumnDef<PlantSystem>[] = [
      {
        accessorKey: 'internalId',
        header: 'ID',
      },
      {
        accessorKey: 'name',
        header: 'Anlage',
      },
       {
        accessorKey: 'type',
        header: 'Anlagentyp',
      },
      {
        accessorKey: 'location',
        header: 'Standort',
      },
      {
        accessorKey: 'operator',
        header: 'Betreiber'
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <GaugeStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'nextInspectionDate',
        header: 'Nächste Prüfung',
        cell: ({ row }) => format(new Date(row.original.nextInspectionDate), 'P', { locale }),
      },
      {
        accessorKey: 'responsible.name',
        header: 'Verantwortlicher',
      },
      {
        id: 'actions',
        cell: ({ row }) => {
            const system = row.original;
            return (
              <div className="text-right" onClick={(e) => e.stopPropagation()}>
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
                            <DeleteSystemButton systemId={system.id} onSuccess={onActionSuccess} asMenuItem />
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
        <div className="flex items-center py-4">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Anlagen durchsuchen..."
                    value={globalFilter}
                    onChange={(event) => setGlobalFilter(event.target.value)}
                    className="pl-10"
                />
            </div>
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
                        <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/systems/${row.original.id}`)}>
                            {row.getVisibleCells().map(cell => (
                                <TableCell key={cell.id}>
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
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
            <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
            >
                {i18n.next}
            </Button>
        </div>
    </div>
  )
}
