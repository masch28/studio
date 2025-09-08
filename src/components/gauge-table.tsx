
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
  type Column,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  Header,
} from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowUpDown, ChevronDown, GripVertical, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import type { Gauge, GaugeStatus } from '@/lib/types';
import { GAUGE_TYPES } from '@/lib/types';
import { cn } from '@/lib/utils';


function Filter({ column }: { column: Column<any, unknown> }) {
    const columnFilterValue = column.getFilterValue();

    return (
        <div className="relative mt-2" onClick={(e) => e.stopPropagation()}>
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                type="text"
                value={(columnFilterValue as string) ?? ''}
                onChange={(e) => column.setFilterValue(e.target.value)}
                placeholder={`Search...`}
                className="w-full border shadow rounded pl-10"
            />
        </div>
    );
}


const getColumns = (): ColumnDef<Gauge>[] => [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    filterFn: 'includesString',
  },
  {
    accessorKey: 'serialNumber',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Serial Number
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     filterFn: 'includesString',
  },
  {
    accessorKey: 'itemNumber',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Item Number
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     filterFn: 'includesString',
  },
  {
    accessorKey: 'supplier',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Supplier
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     filterFn: 'includesString',
  },
  {
    accessorKey: 'responsible',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Responsible
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     filterFn: 'includesString',
  },
  {
    accessorKey: 'location',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Location
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     filterFn: 'includesString',
  },
  {
    accessorKey: 'type',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Type
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Status
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <GaugeStatusBadge status={row.getValue('status')} />,
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'lastCalibrationDate',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Last Calibration
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => format(new Date(row.getValue('lastCalibrationDate')), 'MM/dd/yyyy'),
  },
  {
    accessorKey: 'nextCalibrationDate',
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        Next Calibration
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => format(new Date(row.getValue('nextCalibrationDate')), 'MM/dd/yyyy'),
  },
];

const GAUGE_STATUSES: GaugeStatus[] = ['OK', 'Due Soon', 'Overdue', 'Blocked'];

const reorderColumn = (
  draggedColumnId: string,
  targetColumnId: string,
  columnOrder: string[]
): string[] => {
  const newColumnOrder = [...columnOrder];
  const draggedColumnIndex = newColumnOrder.indexOf(draggedColumnId);
  const targetColumnIndex = newColumnOrder.indexOf(targetColumnId);
  
  newColumnOrder.splice(draggedColumnIndex, 1);
  newColumnOrder.splice(targetColumnIndex, 0, draggedColumnId);
  return newColumnOrder;
};

export function GaugeTable({ gauges, initialStatusFilter }: { gauges: Gauge[], initialStatusFilter?: GaugeStatus }) {
  const router = useRouter();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    supplier: false,
    responsible: false,
    lastCalibrationDate: false,
  });

  const columns = React.useMemo(() => getColumns(), []);
  const [columnOrder, setColumnOrder] = React.useState<string[]>(
    columns.map(c => c.id || c.accessorKey as string)
  );

  React.useEffect(() => {
    if (initialStatusFilter) {
      setColumnFilters([{ id: 'status', value: [initialStatusFilter] }]);
    } else {
        setColumnFilters(prev => prev.filter(f => f.id !== 'status'));
    }
  }, [initialStatusFilter]);

  const [draggedColumn, setDraggedColumn] = React.useState<string | null>(null);

  const table = useReactTable({
    data: gauges,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      columnOrder,
    },
  });

  const handleRowClick = (id: string) => {
    router.push(`/dashboard/gauges/${id}`);
  };

  const handleDragStart = (header: Header<Gauge, unknown>) => {
    setDraggedColumn(header.id);
  };

  const handleDrop = (header: Header<Gauge, unknown>) => {
    if (draggedColumn) {
      setColumnOrder(reorderColumn(draggedColumn, header.id, columnOrder));
    }
    setDraggedColumn(null);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLTableCellElement>) => {
    e.preventDefault();
  };

  const textBasedColumns = ["name", "serialNumber", "itemNumber", "supplier", "responsible", "location"];

  return (
    <div className="w-full">
      <div className="flex items-center py-4 gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Type <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {GAUGE_TYPES.map((type) => (
              <DropdownMenuCheckboxItem
                key={type}
                className="capitalize"
                checked={((table.getColumn('type')?.getFilterValue() as string[]) ?? []).includes(type)}
                onCheckedChange={() => {
                  const currentFilter = (table.getColumn('type')?.getFilterValue() as string[] | undefined) || [];
                  const newFilter = currentFilter.includes(type)
                    ? currentFilter.filter(t => t !== type)
                    : [...currentFilter, type];
                  table.getColumn('type')?.setFilterValue(newFilter.length ? newFilter : undefined);
                }}
              >
                {type}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Status <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {GAUGE_STATUSES.map((status) => (
              <DropdownMenuCheckboxItem
                key={status}
                className="capitalize"
                checked={((table.getColumn('status')?.getFilterValue() as string[]) ?? []).includes(status)}
                onCheckedChange={() => {
                    const currentFilter = (table.getColumn('status')?.getFilterValue() as string[] | undefined) || [];
                    const newFilter = currentFilter.includes(status)
                      ? currentFilter.filter(s => s !== status)
                      : [...currentFilter, status];
                    table.getColumn('status')?.setFilterValue(newFilter.length ? newFilter : undefined);
                }}
              >
                {status}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
         <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Columns <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id.replace(/([A-Z])/g, ' $1')}
                  </DropdownMenuCheckboxItem>
                )
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead 
                    key={header.id}
                    draggable={true}
                    onDragStart={() => handleDragStart(header)}
                    onDragOver={handleDragOver}
                    onDrop={() => handleDrop(header)}
                    className={cn('cursor-grab', {
                        'opacity-50': draggedColumn === header.id
                    })}
                  >
                   <div className="flex items-center">
                    <GripVertical className="h-4 w-4 mr-2 hidden group-hover:inline-block" />
                     {!header.isPlaceholder && flexRender(header.column.columnDef.header, header.getContext())}
                   </div>
                   {header.column.getCanFilter() && textBasedColumns.includes(header.column.id) ? (
                      <Filter column={header.column} />
                    ) : null}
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
                  className={cn("cursor-pointer hover:bg-accent/50", {
                      "text-destructive": row.original.status === 'Blocked'
                  })}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No results.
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
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
          Next
        </Button>
      </div>
    </div>
  );
}

