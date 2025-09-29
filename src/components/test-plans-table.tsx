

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
import { usePermissions } from '@/hooks/use-permissions';
import { EditTestPlanButton } from './edit-test-plan-button';
import { DeleteTestPlanButton } from './delete-test-plan-button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { MoreHorizontal, Printer } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import Link from 'next/link';


export function TestPlansTable({ testPlans, onActionSuccess }: { testPlans: TestPlan[], onActionSuccess?: () => void }) {
  const { i18n } = useI18n();
  const router = useRouter();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const { hasPermission } = usePermissions();
  
  const columns: ColumnDef<TestPlan>[] = React.useMemo(() => {
    const baseColumns: ColumnDef<TestPlan>[] = [
    {
      accessorKey: 'planId',
      header: i18n.planId,
      cell: ({ row }) => <div className="font-mono">{row.original.planId}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Name des Prüfplans',
    },
    {
        accessorKey: 'methods',
        header: 'Prüfmethoden / Produktionsschritte',
        cell: ({ row }) => <div className="truncate max-w-xs">{row.original.methods}</div>,
    },
    {
        accessorKey: 'interval',
        header: 'Intervall',
        cell: ({ row }) => <Badge variant="secondary">{i18n[row.original.interval.replace(/-/g, '') as keyof typeof i18n] || row.original.interval}</Badge>
    },
    {
        accessorKey: 'responsible.name',
        header: 'Verantwortlicher',
    },
  ];

  if(hasPermission('canCreateEditGauges')) {
    baseColumns.push({
        id: 'actions',
        header: () => <div className="text-right">Aktionen</div>,
        cell: ({ row }) => {
            const testPlan = row.original;
            return (
                <div className="text-right" onClick={(e) => e.stopPropagation()}>
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für Prüfplan ${testPlan.planId}`}>
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                             <DropdownMenuItem asChild>
                                <Link href={`/dashboard/test-plans/${testPlan.id}/print`} target="_blank">
                                    <Printer className="mr-2 h-4 w-4" />
                                    <span>{i18n.print}</span>
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <EditTestPlanButton testPlan={testPlan} onTestPlanUpdate={onActionSuccess} asMenuItem />
                            <DeleteTestPlanButton testPlanId={testPlan.id} onActionSuccess={onActionSuccess} asMenuItem />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )
        }
    });
  }

  return baseColumns;
}, [i18n, hasPermission, onActionSuccess]);

  const table = useReactTable({
    data: testPlans,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/test-plans/${id}`);
  };
  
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
              <TooltipProvider key={row.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <TableRow
                      data-state={row.getIsSelected() && 'selected'}
                      className="cursor-pointer hover:bg-accent/50"
                      onClick={() => handleRowClick(row.original.id)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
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
                Keine Ergebnisse.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
