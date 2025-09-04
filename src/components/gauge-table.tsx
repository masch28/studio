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
} from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowUpDown, ChevronDown, Mail, Search } from 'lucide-react';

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
import { markNotificationSentAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';

const getColumns = (
    onNotificationSent: (gaugeId: string) => Promise<void>
): ColumnDef<Gauge>[] => [
  {
    accessorKey: 'name',
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
  },
  {
    accessorKey: 'serialNumber',
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Serial Number
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
  },
  {
    accessorKey: 'itemNumber',
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Item Number
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
  },
  {
    accessorKey: 'supplier',
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Supplier
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
  },
  {
    accessorKey: 'responsible',
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Responsible
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
  },
  {
    accessorKey: 'type',
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Type
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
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
  {
    id: 'actions',
    cell: ({ row }) => {
      const gauge = row.original;
      if (gauge.status !== 'Overdue' && gauge.status !== 'Due Soon') {
        return null;
      }

      const isOverdue = gauge.status === 'Overdue';
      const emailSubject = `Gauge Calibration ${isOverdue ? 'Overdue' : 'Due Soon'}: ${gauge.name}`;
      const emailBody = `
Hello ${gauge.responsible},

This is a reminder that the following gauge is ${isOverdue ? 'overdue for' : 'due soon for'} calibration:

- Name: ${gauge.name}
- Serial Number: ${gauge.serialNumber}
- Item Number: ${gauge.itemNumber}
- Supplier: ${gauge.supplier}
- Last Calibration: ${format(new Date(gauge.lastCalibrationDate), 'PPP')}
- Next Calibration Due: ${format(new Date(gauge.nextCalibrationDate), 'PPP')}
- Location: ${gauge.location}

Please schedule calibration as soon as possible.

Thank you,
GaugeWise System
      `.trim();
      
      const mailtoLink = `mailto:${gauge.responsible.toLowerCase().replace(' ', '.')}@example.com?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

      const handleMailClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onNotificationSent(gauge.id);
        window.location.href = mailtoLink;
      };

      return (
        <Button
          variant="outline"
          size="icon"
          onClick={handleMailClick}
          title="Email Responsible"
        >
            <Mail className="h-4 w-4" />
            <span className="sr-only">Email Responsible</span>
        </Button>
      );
    },
  },
];

const GAUGE_STATUSES: GaugeStatus[] = ['OK', 'Due Soon', 'Overdue'];

export function GaugeTable({ gauges }: { gauges: Gauge[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);

  const handleNotificationSent = async (gaugeId: string) => {
    const result = await markNotificationSentAction(gaugeId);
    if (result.success) {
      toast({
        title: 'Notification Sent',
        description: 'The email notification has been logged.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message || 'Failed to log email notification.',
      });
    }
  };

  const columns = React.useMemo(() => getColumns(handleNotificationSent), [handleNotificationSent]);

  const table = useReactTable({
    data: gauges,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  });

  const handleRowClick = (id: string) => {
    router.push(`/dashboard/gauges/${id}`);
  };

  return (
    <div className="w-full">
      <div className="flex items-center py-4 gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or serial..."
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(event) => table.getColumn('name')?.setFilterValue(event.target.value)}
            className="pl-10"
          />
        </div>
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
                checked={table.getColumn('type')?.getFilterValue() === type}
                onCheckedChange={(value) => {
                  const currentFilter = table.getColumn('type')?.getFilterValue();
                  if (currentFilter === type && !value) {
                     table.getColumn('type')?.setFilterValue(undefined);
                  } else {
                     table.getColumn('type')?.setFilterValue(value ? type : undefined);
                  }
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
                checked={table.getColumn('status')?.getFilterValue() === status}
                onCheckedChange={(value) => {
                   const currentFilter = table.getColumn('status')?.getFilterValue();
                   if (currentFilter === status && !value) {
                      table.getColumn('status')?.setFilterValue(undefined);
                   } else {
                      table.getColumn('status')?.setFilterValue(value ? status : undefined);
                   }
                }}
              >
                {status}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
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
                  className="cursor-pointer hover:bg-accent/10"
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
