

import { getGaugeById } from '@/lib/data';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { AISummary } from '@/components/ai-summary';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, XCircle, Bell, BellOff, Building, PlusCircle, Paperclip, Printer, Ban, QrCode } from 'lucide-react';
import { format } from 'date-fns';
import { EditGaugeButton } from '@/components/edit-gauge-button';
import { DeleteGaugeButton } from '@/components/delete-gauge-button';
import { EmailNotificationButton } from '@/components/email-notification-button';
import { FREQUENCY_OPTIONS, UserRole, Permission } from '@/lib/types';
import { AddCalibrationRecordButton } from '@/components/add-calibration-record-button';
import { BlockGaugeButton } from '@/components/block-gauge-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { EditCalibrationRecordButton } from '@/components/edit-calibration-record-button';
import { DeleteCalibrationRecordButton } from '@/components/delete-calibration-record-button';

interface GaugeDetailPageProps {
    params: { id: string };
    currentUserRole: UserRole;
    permissions: Permission[];
}

export default async function GaugeDetailPage({ params, permissions = [] }: GaugeDetailPageProps) {
  const gauge = await getGaugeById(params.id);
  if (!gauge) {
    notFound();
  }
  
  const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
  const hasPermission = (permission: Permission) => permissions.includes(permission);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
            </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{gauge.name}</h1>
                <p className="text-sm text-muted-foreground">Serial: {gauge.serialNumber}</p>
            </div>
        </div>
        <div className='flex items-center gap-2'>
            <Button variant="outline" asChild>
                <Link href={`/dashboard/gauges/${gauge.id}/label`} target="_blank">
                    <QrCode className="mr-2 h-4 w-4" />
                    Print Label
                </Link>
            </Button>
            {hasPermission('canBlockGauges') && <BlockGaugeButton gauge={gauge} />}
            {hasPermission('canCreateEditGauges') && <EditGaugeButton gauge={gauge} />}
            {hasPermission('canDeleteGauges') && <DeleteGaugeButton gaugeId={gauge.id} />}
        </div>
      </header>
      
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        {gauge.isBlocked && (
            <Alert variant="destructive">
            <Ban className="h-4 w-4" />
            <AlertTitle>This Gauge is Blocked</AlertTitle>
            <AlertDescription>
                This gauge is currently out of service and cannot be used. Calibration records cannot be added.
                {gauge.blockReason && <p className="mt-2 font-semibold">Reason: <span className="font-normal">{gauge.blockReason}</span></p>}
            </AlertDescription>
            </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="lg:col-span-1 md:col-span-2">
                <CardHeader>
                    <CardTitle>Gauge Image</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="aspect-video relative">
                        <Image 
                            src={gauge.imageUrl || "https://picsum.photos/600/400"}
                            alt={gauge.name} 
                            fill
                            className="rounded-md object-contain"
                            data-ai-hint="gauge instrument"
                        />
                    </div>
                </CardContent>
            </Card>
            <Card>
            <CardHeader>
                <CardTitle>Details</CardTitle>
                <CardDescription>General information about the gauge.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
                <div className="flex justify-between">
                <span className="text-muted-foreground">Item Number</span>
                <span>{gauge.itemNumber}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Supplier</span>
                <span>{gauge.supplier}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <span>{gauge.type}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Location</span>
                <span>{gauge.location}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Responsible</span>
                <span>{gauge.responsible.name}</span>
                </div>
            </CardContent>
            </Card>
            <Card className="flex flex-col">
            <CardHeader>
                <CardTitle>Calibration Status</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm flex-grow">
                <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Status</span>
                <GaugeStatusBadge status={gauge.status} />
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Last Calibration</span>
                <span>{format(new Date(gauge.lastCalibrationDate), 'PPP')}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Next Calibration</span>
                <span>{format(new Date(gauge.nextCalibrationDate), 'PPP')}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">Frequency</span>
                <span>{gauge.calibrationFrequency} ({frequencyInDays} days)</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Calibration Type</span>
                    <span>{gauge.calibrationType}</span>
                </div>
                {gauge.calibrationType === 'External' && gauge.calibratingCorporation && (
                    <div className="flex justify-between items-start">
                        <span className="text-muted-foreground flex items-center gap-2"><Building className="h-4 w-4" /> Corporation</span>
                        <span className="text-right">{gauge.calibratingCorporation.name}</span>
                    </div>
                )}
                {(gauge.status === 'Overdue' || gauge.status === 'Due Soon') && !gauge.isBlocked && (
                <div className="flex justify-between items-center border-t pt-4 mt-2">
                    <span className="text-muted-foreground">Notifications Sent</span>
                    <span className='flex items-center gap-2'>
                    {gauge.notificationsSent > 0 ? (
                        <>
                        <Bell className="h-5 w-5 text-chart-2" />
                        <span>{gauge.notificationsSent}</span>
                        </>
                    ) : (
                        <>
                        <BellOff className="h-5 w-5 text-destructive" />
                        <span>None</span>
                        </>
                    )}
                    </span>
                </div>
                )}
            </CardContent>
            {(gauge.status === 'Overdue' || gauge.status === 'Due Soon') && !gauge.isBlocked && (
                <CardFooter>
                    <EmailNotificationButton gauge={gauge} />
                </CardFooter>
            )}
            </Card>
            <div className="md:col-span-2 lg:col-span-3">
            <AISummary gauge={gauge} />
            </div>
        </div>

        <Card>
            <CardHeader className='flex-row items-center justify-between'>
                <div>
                    <CardTitle>Calibration History</CardTitle>
                    <CardDescription>A complete log of all calibration events for this gauge.</CardDescription>
                </div>
                {hasPermission('canAddCalibrationRecords') && <AddCalibrationRecordButton gauge={gauge} />}
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Technician</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">As Found</TableHead>
                    <TableHead className="text-right">As Left</TableHead>
                    <TableHead className="text-center">OOT</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Certificate</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {gauge.calibrationHistory.map((record) => (
                    <TableRow key={record.id}>
                    <TableCell>{format(new Date(record.date), 'PPP')}</TableCell>
                    <TableCell>{record.technician}</TableCell>
                    <TableCell>{record.type}</TableCell>
                    <TableCell className="text-right">{record.asFound?.toFixed(4) ?? 'N/A'}</TableCell>
                    <TableCell className="text-right">{record.asLeft?.toFixed(4) ?? 'N/A'}</TableCell>
                    <TableCell className="text-center">
                        {record.isOOT === null ? 'N/A' : record.isOOT ? (
                            <XCircle className="h-5 w-5 text-destructive inline-block" />
                        ) : (
                            <CheckCircle className="h-5 w-5 text-chart-2 inline-block" />
                        )}
                    </TableCell>
                    <TableCell>{record.notes ?? 'N/A'}</TableCell>
                    <TableCell>
                        {record.certificateUrl ? (
                        <Button variant="outline" size="sm" asChild>
                            <a href={record.certificateUrl} target="_blank" rel="noopener noreferrer">
                            <Paperclip className="mr-2 h-3 w-3" />
                            View PDF
                            </a>
                        </Button>
                        ) : 'None'}
                    </TableCell>
                    <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                            <Button variant="outline" size="icon" asChild>
                                <Link href={`/dashboard/gauges/${gauge.id}/history/${record.id}/report`}>
                                    <Printer className="h-4 w-4" />
                                    <span className="sr-only">Print Report</span>
                                </Link>
                            </Button>
                            {hasPermission('canAddCalibrationRecords') && (
                                <>
                                    <EditCalibrationRecordButton gauge={gauge} record={record} />
                                    <DeleteCalibrationRecordButton gaugeId={gauge.id} recordId={record.id} />
                                </>
                            )}
                        </div>
                    </TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
