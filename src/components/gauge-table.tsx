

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
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  Header,
} from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { ArrowUpDown, ChevronDown, GripVertical, Search, ArrowUp, ArrowDown, Ban, MoreHorizontal, X, Copy, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import type { Gauge, GaugeStatus, GaugeType, CalibrationType, GaugeTypeObject, FrequencyOption } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { EditGaugeButton } from './edit-gauge-button';
import { DeleteGaugeButton } from './delete-gauge-button';
import { useRefresh } from '@/hooks/use-refresh';
import Link from 'next/link';
import { getAllGaugeTypes } from '@/lib/actions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { AddTrackingNumberForm } from './add-tracking-number-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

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

const GAUGE_STATUSES: GaugeStatus[] = ['OK', 'Due Soon', 'Overdue', 'Blocked', 'In Service'];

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

const defaultColumnOrder = [
    'itemNumber',
    'name',
    'nextCalibrationDate',
    'lastCalibrationDate',
    'calibrationFrequency',
    'calibrationType',
    'status',
    'type',
    'location',
    'responsible.name',
    'serialNumber',
    'supplier',
]

const GAUGE_TABLE_SORTING_KEY = 'gauge-table-sorting-v1';
const GAUGE_TABLE_COLUMN_ORDER_KEY = 'gauge-table-column-order-v1';

export function GaugeTable({ gauges, onDuplicate }: { gauges: Gauge[], onDuplicate: (gauge: Gauge) => void; }) {
  const router = useRouter();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { hasPermission } = usePermissions();
  const { triggerRefresh } = useRefresh();
  
  const [sorting, setSorting] = React.useState<SortingState>(() => {
    if (typeof window !== 'undefined') {
      const savedSorting = localStorage.getItem(GAUGE_TABLE_SORTING_KEY);
      if (savedSorting) {
        return JSON.parse(savedSorting);
      }
    }
    return [{ id: 'name', desc: false }];
  });

  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    serialNumber: false,
    supplier: false,
    lastCalibrationDate: true,
    'responsible.name': false,
    calibrationFrequency: true,
  });
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [gaugeTypes, setGaugeTypes] = React.useState<GaugeTypeObject[]>([]);
  
  const [columnOrder, setColumnOrder] = React.useState<string[]>(() => {
      if (typeof window === 'undefined') {
        return defaultColumnOrder
      }
      const savedOrder = window.localStorage.getItem(GAUGE_TABLE_COLUMN_ORDER_KEY);
      return savedOrder ? JSON.parse(savedOrder) : defaultColumnOrder
    }
  );

  React.useEffect(() => {
    async function fetchGaugeTypes() {
      const types = await getAllGaugeTypes();
      setGaugeTypes(types);
    }
    fetchGaugeTypes();
  }, []);

  const [draggedColumn, setDraggedColumn] = React.useState<string | null>(null);
  
  React.useEffect(() => {
    localStorage.setItem(GAUGE_TABLE_SORTING_KEY, JSON.stringify(sorting));
  }, [sorting]);

  React.useEffect(() => {
    window.localStorage.setItem(GAUGE_TABLE_COLUMN_ORDER_KEY, JSON.stringify(columnOrder));
  }, [columnOrder]);

  const columns: ColumnDef<Gauge>[] = React.useMemo(() => {
    const baseColumns: ColumnDef<Gauge>[] = [
      {
        accessorKey: 'itemNumber',
        header: ({ column }) => <SortableHeader column={column}>{i18n.itemNumber}</SortableHeader>,
        enableReordering: true,
      },
      {
        accessorKey: 'name',
        header: ({ column }) => <SortableHeader column={column}>{i18n.name}</SortableHeader>,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            {row.original.isBlocked && <Ban className="h-4 w-4 text-inherit" />}
            <span>{row.getValue('name')}</span>
          </div>
        ),
        enableReordering: true,
      },
      {
        accessorKey: 'serialNumber',
        header: ({ column }) => <SortableHeader column={column}>{i18n.serialNumber}</SortableHeader>,
        enableReordering: true,
      },
      {
        accessorKey: 'supplier',
        header: ({ column }) => <SortableHeader column={column}>{i18n.supplier}</SortableHeader>,
        enableReordering: true,
      },
      {
        accessorKey: 'responsible.name',
        header: ({ column }) => <SortableHeader column={column}>{i18n.responsible}</SortableHeader>,
        enableReordering: true,
      },
      {
        accessorKey: 'location',
        header: ({ column }) => <SortableHeader column={column}>{i18n.location}</SortableHeader>,
        enableReordering: true,
      },
      {
        accessorKey: 'type',
        header: ({ column }) => <SortableHeader column={column}>{i18n.type}</SortableHeader>,
        cell: ({ row }) => {
            const type = row.getValue('type') as GaugeType;
            const typeKey = (type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n;
            return i18n[typeKey] || type;
        },
        filterFn: (row, id, value) => {
          return value.includes(row.getValue(id));
        },
        enableReordering: true,
      },
      {
        accessorKey: 'calibrationType',
        header: ({ column }) => <SortableHeader column={column}>{i18n.calibrationType}</SortableHeader>,
        cell: ({ row }) => {
            const calType = row.getValue('calibrationType') as CalibrationType;
            return i18n[calType.toLowerCase() as keyof typeof i18n] || calType;
        },
        enableReordering: true,
      },
      {
        accessorKey: 'status',
        header: ({ column }) => <SortableHeader column={column}>{i18n.status}</SortableHeader>,
        cell: ({ row }) => <GaugeStatusBadge status={row.getValue('status')} />,
        filterFn: (row, id, value) => {
          return value.includes(row.getValue(id));
        },
        enableReordering: true,
      },
      {
        accessorKey: 'lastCalibrationDate',
        header: ({ column }) => <SortableHeader column={column}>{i18n.lastCalibration}</SortableHeader>,
        cell: ({ row }) => format(new Date(row.getValue('lastCalibrationDate')), 'P', { locale }),
        enableReordering: true,
      },
      {
        accessorKey: 'nextCalibrationDate',
        header: ({ column }) => <SortableHeader column={column}>{i18n.nextCalibration}</SortableHeader>,
        cell: ({ row }) => format(new Date(row.getValue('nextCalibrationDate')), 'P', { locale }),
        enableReordering: true,
      },
      {
        accessorKey: 'calibrationFrequency',
        header: ({ column }) => <SortableHeader column={column}>{i18n.calibrationFrequency}</SortableHeader>,
        cell: ({ row }) => {
            const frequency = row.getValue('calibrationFrequency') as FrequencyOption;
            const freqKey = frequency.toLowerCase().replace('-', '') as keyof typeof i18n;
            return i18n[freqKey] || frequency;
        },
        enableReordering: true,
      },
  ];

  if (hasPermission('canCreateEditGauges') || hasPermission('canDeleteGauges')) {
      baseColumns.push({
        id: 'actions',
        header: () => <div className="text-right">{i18n.actions}</div>,
        cell: ({ row }) => {
            const gauge = row.original;
            return (
                <div className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für Prüfmittel ${gauge.name}`}>
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                             <DropdownMenuItem asChild>
                                <Link href={`/dashboard/gauges/${gauge.id}/report`} target="_blank">
                                    {i18n.printReport}
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => onDuplicate(gauge)}>
                                <Copy className="mr-2 h-4 w-4" />
                                Duplizieren
                            </DropdownMenuItem>
                            <EditGaugeButton gauge={gauge} onGaugeUpdate={triggerRefresh} asMenuItem />
                            <DeleteGaugeButton gaugeId={gauge.id} onActionSuccess={triggerRefresh} asMenuItem />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )
        },
        enableHiding: false,
        enableReordering: false,
      });
  }
  
  return baseColumns;

}, [i18n, locale, hasPermission, triggerRefresh, onDuplicate]);

  const finalColumnOrder = hasPermission('canCreateEditGauges') || hasPermission('canDeleteGauges')
    ? [...columnOrder.filter(id => id !== 'actions'), 'actions']
    : columnOrder;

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
    onGlobalFilterChange: setGlobalFilter,
    onColumnOrderChange: setColumnOrder,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      globalFilter,
      columnOrder: finalColumnOrder,
    },
  });

  const handleRowClick = (id: string) => {
    router.push(`/dashboard/gauges/${id}`);
  };

  const handleDragStart = (header: Header<Gauge, unknown>) => {
    if (!(header.column.columnDef.enableReordering ?? true)) return;
    setDraggedColumn(header.id);
  };

  const handleDrop = (header: Header<Gauge, unknown>) => {
    if (draggedColumn && (header.column.columnDef.enableReordering ?? true)) {
      setColumnOrder(reorderColumn(draggedColumn, header.id, columnOrder));
    }
    setDraggedColumn(null);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLTableCellElement>) => {
    e.preventDefault();
  };

  const columnDisplayNames: { [key: string]: keyof typeof i18n } = {
    itemNumber: 'itemNumber',
    name: 'name',
    serialNumber: 'serialNumber',
    supplier: 'supplier',
    'responsible.name': 'responsible',
    location: 'location',
    type: 'type',
    calibrationType: 'calibrationType',
    status: 'status',
    lastCalibrationDate: 'lastCalibration',
    nextCalibrationDate: 'nextCalibration',
    calibrationFrequency: 'calibrationFrequency',
  };


  return (
    <div className="w-full">
      <div className="flex items-center py-4 gap-4">
        <div className="relative flex-grow border rounded-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={i18n.searchAllColumns}
            value={globalFilter ?? ''}
            onChange={(event) => setGlobalFilter(event.target.value)}
            className="pl-10 pr-10 border-none h-9"
          />
          {globalFilter && (
            <Button 
                variant="ghost" 
                size="icon" 
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setGlobalFilter('')}
            >
                <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline">
                {i18n.type} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {gaugeTypes.map((type) => {
                const typeKey = (type.name.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n;
                const translatedType = i18n[typeKey] || type.name;
                return (
                <DropdownMenuCheckboxItem
                    key={type.id}
                    className="capitalize"
                    checked={((table.getColumn('type')?.getFilterValue() as string[]) ?? []).includes(type.name)}
                    onCheckedChange={() => {
                    const currentFilter = (table.getColumn('type')?.getFilterValue() as string[] | undefined) || [];
                    const newFilter = currentFilter.includes(type.name)
                        ? currentFilter.filter(t => t !== type.name)
                        : [...currentFilter, type.name];
                    table.getColumn('type')?.setFilterValue(newFilter.length ? newFilter : undefined);
                    }}
                >
                    {translatedType}
                </DropdownMenuCheckboxItem>
                )})}
            </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline">
                {i18n.status} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {GAUGE_STATUSES.map((status) => {
                const statusKey = status.toLowerCase().replace(/\s+/g, '') as keyof typeof i18n;
                const translatedStatus = i18n[statusKey] || status;
                return (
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
                    {translatedStatus}
                </DropdownMenuCheckboxItem>
                )})}
            </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline">
                {i18n.columns} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => {
                    const i18nKey = columnDisplayNames[column.id];
                    const translatedHeader = i18n[i18nKey] || column.id;
                    return (
                    <DropdownMenuCheckboxItem
                        key={column.id}
                        className="capitalize"
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) =>
                        column.toggleVisibility(!!value)
                        }
                    >
                        {translatedHeader}
                    </DropdownMenuCheckboxItem>
                    )
                })}
            </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </div>
      <div className="rounded-md border">
        <div className="overflow-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead 
                        key={header.id}
                        draggable={header.column.columnDef.enableReordering ?? true}
                        onDragStart={() => handleDragStart(header)}
                        onDragOver={handleDragOver}
                        onDrop={() => handleDrop(header)}
                        className={cn(
                          (header.column.columnDef.enableReordering ?? true) && 'cursor-grab group',
                          draggedColumn === header.id && 'opacity-50',
                          'hover:bg-muted'
                        )}
                      >
                      <div className="flex items-center">
                        {(header.column.columnDef.enableReordering ?? true) && <GripVertical className="h-4 w-4 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />}
                        {!header.isPlaceholder && flexRender(header.column.columnDef.header, header.getContext())}
                      </div>
                      </TableHead>
                    )
                  })}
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
                          className={cn("cursor-pointer hover:bg-accent/50", {
                              "text-destructive": row.original.status === 'Blocked'
                          })}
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
                    {i18n.noResults}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
       <div className="flex items-center justify-between space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {i18n.showingGauges && i18n.showingGauges.replace('{filteredCount}', String(table.getFilteredRowModel().rows.length)).replace('{totalCount}', String(table.getCoreRowModel().rows.length))}
        </div>
        <div className="flex items-center space-x-6 lg:space-x-8">
            <div className="flex items-center space-x-2">
                <p className="text-sm font-medium">Zeilen pro Seite</p>
                <Select
                    value={`${table.getState().pagination.pageSize}`}
                    onValueChange={(value) => {
                    table.setPageSize(Number(value))
                    }}
                >
                    <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue placeholder={table.getState().pagination.pageSize} />
                    </SelectTrigger>
                    <SelectContent side="top">
                    {[10, 20, 50, gauges.length].map((pageSize) => (
                        <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize === gauges.length ? "Alle" : pageSize}
                        </SelectItem>
                    ))}
                    </SelectContent>
                </Select>
            </div>
              <div className="flex items-center space-x-2">
                <div className="flex w-[100px] items-center justify-center text-sm font-medium">
                    {i18n.pageOf
                        .replace('{currentPage}', String(table.getState().pagination.pageIndex + 1))
                        .replace('{pageCount}', String(table.getPageCount()))}
                </div>
                <Button
                    variant="outline"
                    className="hidden h-8 w-8 p-0 lg:flex"
                    onClick={() => table.setPageIndex(0)}
                    disabled={!table.getCanPreviousPage()}
                    >
                    <span className="sr-only">Go to first page</span>
                    <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button
                    variant="outline"
                    className="h-8 w-8 p-0"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    >
                    <span className="sr-only">Go to previous page</span>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                    variant="outline"
                    className="h-8 w-8 p-0"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    >
                    <span className="sr-only">Go to next page</span>
                    <ChevronRight className="h-4 w-4" />
                </Button>
                  <Button
                    variant="outline"
                    className="hidden h-8 w-8 p-0 lg:flex"
                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                    disabled={!table.getCanNextPage()}
                    >
                    <span className="sr-only">Go to last page</span>
                    <ChevronsRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
      </div>
    </div>
  );
}
