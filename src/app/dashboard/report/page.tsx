
import { getAllGauges } from '@/lib/data';
import { ReportPrintButton } from '@/components/report-print-button';
import { Button } from '@/components/ui/button';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';

export default async function ReportPage() {
  const gauges = await getAllGauges();
  gauges.sort((a, b) => a.itemNumber.localeCompare(b.itemNumber));

  return (
    <div className="p-4 md:p-6 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Dashboard</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Full Inventory Report</h1>
        </div>
        <ReportPrintButton />
      </header>
      
      <div className="prose dark:prose-invert max-w-none">
        <h2 className="text-xl font-semibold border-b pb-2 mb-4">Complete Gauge Inventory List</h2>
        <p className="text-muted-foreground">
          The following is a complete list of all gauges in the system as of {format(new Date(), 'PPP')}. The list is sorted by Item Number.
        </p>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Item Number</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Responsible</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Next Calibration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {gauges.length > 0 ? (
              gauges.map((gauge) => (
                <TableRow key={gauge.id}>
                  <TableCell>{gauge.name}</TableCell>
                  <TableCell>{gauge.itemNumber}</TableCell>
                  <TableCell>{gauge.location}</TableCell>
                  <TableCell>{gauge.responsible}</TableCell>
                  <TableCell>
                    <GaugeStatusBadge status={gauge.status} />
                  </TableCell>
                  <TableCell>{format(new Date(gauge.nextCalibrationDate), "'CW' II, yyyy")}</TableCell>
                </TableRow>
              ))
            ) : (
                <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">
                    There are no gauges in the inventory.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
