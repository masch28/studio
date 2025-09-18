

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
import { ArrowUpDown, Pencil, Search, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Person, UserRole } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { DeletePersonButton } from './delete-person-button';
import { useRefresh } from '@/hooks/use-refresh';
import { EditPersonButton } from './edit-person-button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';


export function PeopleTable({ people }: { people: Person[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const router = useRouter();
  const { i18n } = useI18n();
  const { hasPermission } = usePermissions();
  const { triggerRefresh } = useRefresh();
  
  const columns: ColumnDef<Person>[] = React.useMemo(() => {
      const cols: ColumnDef<Person>[] = [
        {
          accessorKey: 'name',
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
              {i18n.name}
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          ),
        },
        {
          accessorKey: 'email',
          header: i18n.email,
        },
        {
          accessorKey: 'role',
          header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
              {i18n.role}
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          ),
          cell: ({ row }) => {
            const role = row.getValue('role') as UserRole;
            const variant = role === 'Admin' ? 'default' : role === 'User' ? 'secondary' : 'outline';
            const translatedRole = i18n[role.toLowerCase() as keyof typeof i18n] || role;
            return <Badge variant={variant as any}>{translatedRole}</Badge>;
          }
        },
    ];

    if(hasPermission('canManagePeople')) {
        cols.push({
            id: 'actions',
            header: () => <div className="text-right">{i18n.actions}</div>,
            cell: ({ row }) => {
                const person = row.original;
                return (
                     <div className="text-right" onClick={(e) => e.stopPropagation()} onMouseEnter={(e) => e.currentTarget.closest('tr')?.classList.remove('hover:bg-accent/50')} onMouseLeave={(e) => e.currentTarget.closest('tr')?.classList.add('hover:bg-accent/50')}>
                        <div className="flex items-center justify-end gap-2">
                             <EditPersonButton person={person} isIcon />
                             <DeletePersonButton personId={person.id} onActionSuccess={triggerRefresh} />
                        </div>
                    </div>
                )
            }
        });
    }

    return cols;
  }, [i18n, hasPermission, triggerRefresh]);

  const table = useReactTable({
    data: people,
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
    router.push(`/dashboard/people/${id}`);
  };

  return (
    <>
      <div className="w-full">
          <div className="flex items-center py-4">
              <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                  placeholder={i18n.searchPeople}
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
                  <TooltipProvider key={row.id}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <TableRow
                          data-state={row.getIsSelected() && 'selected'}
                          onClick={() => handleRowClick(row.original.id)}
                          className={cn("cursor-pointer hover:bg-accent/50")}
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
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    {i18n.noPeopleFound}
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
    </>
  );
}
