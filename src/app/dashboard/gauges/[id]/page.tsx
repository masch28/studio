

'use client';
import { getGaugeById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, XCircle, Bell, BellOff, Building, PlusCircle, Paperclip, Printer, Ban, QrCode, Wrench, AlertTriangle, FileText, ChevronRight, Calendar, Banknote, Loader2, Pencil, ClipboardCheck } from 'lucide-react';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { EditGaugeButton } from '@/components/edit-gauge-button';
import { DeleteGaugeButton } from '@/components/delete-gauge-button';
import { EmailNotificationButton } from '@/components/email-notification-button';
import { FREQUENCY_OPTIONS, Gauge, Audit } from '@/lib/types';
import { AddCalibrationRecordButton } from '@/components/add-calibration-record-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { EditCalibrationRecordButton } from '@/components/edit-calibration-record-button';
import { DeleteCalibrationRecordButton } from '@/components/delete-calibration-record-button';
import { useI18n } from '@/hooks/use-i18n';
import { useEffect, useState, useCallback } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { ManageServiceButton } from '@/components/manage-service-button';
import { BlockGaugeButton } from '@/components/block-gauge-button';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


export default function GaugeDetailPage() {
  const { i18n, language } = useI18n();
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const { hasPermission } = usePermissions();
  const locale = language === 'de' ? de : enUS;
  const { refreshKey, triggerRefresh } = useRefresh();

  const fetchGauge = useCallback(async () => {
    setLoading(true);
    try {
        const gaugeData = await getGaugeById(params.id);
        if (!gaugeData) {
          notFound();
        }
        setGauge(gaugeData);
    } catch (e) {
        notFound();
    } finally {
        setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchGauge();
  }, [params.id, refreshKey, fetchGauge]);

  const handleEditClick = (record: any) => {
    if (hasPermission('canAddCalibrationRecords')) {
      setEditingRecord(record);
      setIsRecordFormOpen(true);
    }
  }

  const closeForm = () => {
    setIsRecordFormOpen(false);
    setEditingRecord(null);
  }

  if (loading || !gauge) {
    return (
        <div className="flex h-full w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
  
  const gaugeTypeKey = (gauge.type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n;
  const translatedType = i18n[gaugeTypeKey] || gauge.type;

  const frequencyKey = gauge.calibrationFrequency.toLowerCase().replace('-', '') as keyof typeof i18n;
  const translatedFrequency = i18n[frequencyKey] || gauge.calibrationFrequency;

  const isReturnDateOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < new Date() && !isToday(new Date(gauge.expectedReturnDate));

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">{i18n.back}</span>
            </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{gauge.name}</h1>
                <p className="text-sm text-muted-foreground">{i18n.serialNumber}: {gauge.serialNumber}</p>
            </div>
        </div>
        <div className='flex items-center gap-2'>
            <Button variant="outline" asChild>
                <Link href={`/dashboard/gauges/${gauge.id}/label`} target="_blank">
                    <QrCode className="mr-2 h-4 w-4" />
                    {i18n.printLabel}
                </Link>
            </Button>
            {hasPermission('canBlockGauges') && <ManageServiceButton gauge={gauge} onActionSuccess={triggerRefresh} />}
            {hasPermission('canCreateEditGauges') && <EditGaugeButton gauge={gauge} onGaugeUpdate={triggerRefresh} />}
            {hasPermission('canBlockGauges') && <BlockGaugeButton gauge={gauge} onActionSuccess={triggerRefresh} />}
            {hasPermission('canDeleteGauges') && <DeleteGaugeButton gaugeId={gauge.id} />}
        </div>
      </header>
      
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        {gauge.isBlocked && (
            <Alert variant="destructive">
            <Ban className="h-4 w-4" />
            <AlertTitle>{i18n.thisGaugeIsBlocked}</AlertTitle>
            <AlertDescription>
                {i18n.blockedGaugeDescription}
                {gauge.blockReason && <p className="mt-2 font-semibold">{i18n.reason}: <span className="font-normal">{gauge.blockReason}</span></p>}
            </AlertDescription>
            </Alert>
        )}
        
         {gauge.status === 'In Service' && gauge.serviceProvider && (
            <Alert variant="default" className={cn(
                isReturnDateOverdue 
                ? 'bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800'
                : 'bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800'
            )}>
                {isReturnDateOverdue 
                    ? <AlertTriangle className="h-4 w-4 !text-amber-600 dark:!text-amber-400" />
                    : <Wrench className="h-4 w-4 !text-blue-600 dark:!text-blue-400" />
                }
                <AlertTitle className={cn(
                     isReturnDateOverdue 
                     ? 'text-amber-800 dark:text-amber-300'
                     : 'text-blue-800 dark:text-blue-300'
                )}>
                    {isReturnDateOverdue ? 'Return Overdue' : 'Out for Service'}
                </AlertTitle>
                <AlertDescription className={cn(
                     isReturnDateOverdue 
                     ? 'text-amber-700 dark:text-amber-300/80'
                     : 'text-blue-700 dark:text-blue-300/80'
                )}>
                    This gauge was sent to <span className="font-semibold">{gauge.serviceProvider.name}</span> on {format(new Date(gauge.sentForServiceDate!), 'PPP', { locale })}.
                    {gauge.expectedReturnDate && ` It was expected back on ${format(new Date(gauge.expectedReturnDate), 'PPP', { locale })}.`}
                    {isReturnDateOverdue && ` It is now ${differenceInDays(new Date(), new Date(gauge.expectedReturnDate!))} days overdue.`}
                    {gauge.replacementGaugeId === 'provider-replacement' && ` A replacement has been provided by the service provider.`}
                    {gauge.replacementGauge && ` It has been temporarily replaced by ${gauge.replacementGauge.name} (${gauge.replacementGauge.itemNumber}).`}
                     <Button variant="outline" size="sm" asChild className="ml-4 mt-2">
                        <Link href={`/dashboard/gauges/${gauge.id}/delivery-note`} target="_blank">
                            <Printer className="mr-2 h-3 w-3" />
                            Print Delivery Note
                        </Link>
                    </Button>
                </AlertDescription>
            </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="lg:col-span-1 md:col-span-2">
                <CardHeader>
                    <CardTitle>{i18n.gaugeImage}</CardTitle>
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
                <CardTitle>{i18n.details}</CardTitle>
                <CardDescription>{i18n.generalInformation}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">{i18n.itemNumber}</span>
                    <span>{gauge.itemNumber}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">{i18n.supplier}</span>
                    <span>{gauge.supplier}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">{i18n.type}</span>
                    <span>{translatedType}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">{i18n.location}</span>
                    <span>{gauge.location}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">{i18n.responsible}</span>
                    <span>{gauge.responsible?.name || 'N/A'}</span>
                </div>
                {gauge.purchaseDate && (
                    <div className="flex justify-between items-center border-t pt-4">
                        <span className="text-muted-foreground flex items-center gap-2"><Calendar className="h-4 w-4" /> Date of Purchase</span>
                        <span>{format(new Date(gauge.purchaseDate), 'P', { locale })}</span>
                    </div>
                )}
                {gauge.acquisitionCost && (
                     <div className="flex justify-between items-center">
                        <span className="text-muted-foreground flex items-center gap-2"><Banknote className="h-4 w-4" /> Acquisition Cost</span>
                        <span>
                            {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
                                style: 'currency',
                                currency: 'EUR',
                            }).format(gauge.acquisitionCost)}
                        </span>
                    </div>
                )}
                 {gauge.serviceContract && (
                    <>
                        <Separator className="my-2" />
                        <div className="space-y-2">
                            <span className="text-muted-foreground">Service Contract</span>
                            <Link href={`/dashboard/contracts/${gauge.serviceContract.id}`} className="block -m-3 p-3 hover:bg-accent/50 rounded-lg">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <FileText className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="font-medium">{gauge.serviceContract.contractId}</p>
                                            {gauge.serviceContract.serviceProvider && (
                                                <p className="text-xs text-muted-foreground">by {gauge.serviceContract.serviceProvider.name}</p>
                                            )}
                                        </div>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                </div>
                            </Link>
                        </div>
                    </>
                )}
            </CardContent>
            </Card>
            <Card className="flex flex-col">
            <CardHeader>
                <CardTitle>{i18n.calibrationStatus}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm flex-grow">
                <div className="flex justify-between items-center">
                <span className="text-muted-foreground">{i18n.status}</span>
                <GaugeStatusBadge status={gauge.status} />
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">{i18n.lastCalibration}</span>
                <span>{format(new Date(gauge.lastCalibrationDate), 'P', { locale })}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">{i18n.nextCalibration}</span>
                <span>{format(new Date(gauge.nextCalibrationDate), 'P', { locale })}</span>
                </div>
                <div className="flex justify-between">
                <span className="text-muted-foreground">{i18n.calibrationFrequency}</span>
                <span>{translatedFrequency} ({frequencyInDays} {i18n.days})</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">{i18n.calibrationType}</span>
                    <span>{i18n[gauge.calibrationType.toLowerCase() as keyof typeof i18n]}</span>
                </div>
                {gauge.calibrationType === 'External' && gauge.calibratingCorporation && (
                    <div className="flex justify-between items-start">
                        <span className="text-muted-foreground flex items-center gap-2"><Building className="h-4 w-4" /> {i18n.serviceProvider}</span>
                        <span className="text-right">{gauge.calibratingCorporation.name}</span>
                    </div>
                )}
                {gauge.calibrationMethod && (
                    <div className="flex justify-between items-start">
                        <span className="text-muted-foreground flex items-center gap-2"><FileText className="h-4 w-4" /> Method</span>
                        <span className="text-right">{gauge.calibrationMethod}</span>
                    </div>
                )}
                {(gauge.status === 'Overdue' || gauge.status === 'Due Soon') && !gauge.isBlocked && (
                <div className="flex justify-between items-center border-t pt-4 mt-2">
                    <span className="text-muted-foreground">{i18n.notificationsSent}</span>
                    <span className='flex items-center gap-2'>
                    {gauge.notificationsSent > 0 ? (
                        <>
                        <Bell className="h-5 w-5 text-chart-2" />
                        <span>{gauge.notificationsSent}</span>
                        </>
                    ) : (
                        <>
                        <BellOff className="h-5 w-5 text-destructive" />
                        <span>{i18n.none}</span>
                        </>
                    )}
                    </span>
                </div>
                )}
            </CardContent>
            {(gauge.status === 'Overdue' || gauge.status === 'Due Soon') && !gauge.isBlocked && (
                <CardFooter>
                    <EmailNotificationButton gauge={gauge} onActionSuccess={triggerRefresh} />
                </CardFooter>
            )}
            </Card>

        </div>

        <Card>
            <CardHeader className='flex-row items-center justify-between'>
                <CardTitle>Event History</CardTitle>
                 {hasPermission('canAddCalibrationRecords') && 
                    <AddCalibrationRecordButton 
                        gauge={gauge} 
                        onRecordAdd={triggerRefresh} 
                        onOpenChange={setIsRecordFormOpen}
                    />
                }
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="calibrations">
                    <TabsList>
                        <TabsTrigger value="calibrations">Calibrations</TabsTrigger>
                        <TabsTrigger value="audits">{i18n.specialaudits}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="calibrations">
                        <Table>
                            <TableHeader>
                            <TableRow>
                                <TableHead>{i18n.date}</TableHead>
                                <TableHead>{i18n.technician}</TableHead>
                                <TableHead>{i18n.type}</TableHead>
                                <TableHead className="text-right">{i18n.asFound}</TableHead>
                                <TableHead className="text-right">{i18n.asLeft}</TableHead>
                                <TableHead className="text-center">{i18n.oot}</TableHead>
                                <TableHead>{i18n.notes}</TableHead>
                                <TableHead>{i18n.certificate}</TableHead>
                                <TableHead className="text-right">{i18n.actions}</TableHead>
                            </TableRow>
                            </TableHeader>
                            <TableBody>
                            {gauge.calibrationHistory.map((record) => (
                                <TableRow 
                                    key={record.id} 
                                    onClick={() => handleEditClick(record)} 
                                    className={cn(hasPermission('canAddCalibrationRecords') && "cursor-pointer hover:bg-accent/50")}
                                >
                                <TableCell>{format(new Date(record.date), 'P', { locale })}</TableCell>
                                <TableCell>{record.technician}</TableCell>
                                <TableCell>{i18n[record.type.toLowerCase() as keyof typeof i18n]}</TableCell>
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
                                    <div onClick={(e) => e.stopPropagation()}>
                                        {record.certificateUrl ? (
                                        <Button variant="ghost" size="sm" asChild>
                                            <a href={record.certificateUrl} target="_blank" rel="noopener noreferrer">
                                            <Paperclip className="mr-2 h-3 w-3" />
                                            {i18n.viewPDF}
                                            </a>
                                        </Button>
                                        ) : i18n.none}
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                                        <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-muted-foreground hover:text-foreground hover:scale-110 transition-all">
                                            <Link href={`/dashboard/gauges/${gauge.id}/history/${record.id}/report`}>
                                                <Printer className="h-4 w-4" />
                                                <span className="sr-only">{i18n.printReport}</span>
                                            </Link>
                                        </Button>
                                        {hasPermission('canAddCalibrationRecords') && (
                                            <>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground hover:scale-110 transition-all" onClick={() => handleEditClick(record)}>
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    <span className="sr-only">Edit</span>
                                                </Button>
                                                <DeleteCalibrationRecordButton gaugeId={gauge.id} recordId={record.id} onRecordDelete={triggerRefresh}/>
                                            </>
                                        )}
                                    </div>
                                </TableCell>
                                </TableRow>
                            ))}
                            </TableBody>
                        </Table>
                    </TabsContent>
                    <TabsContent value="audits">
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Product</TableHead>
                                    <TableHead>Result</TableHead>
                                    <TableHead>Responsible</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                             <TableBody>
                                {gauge.audits?.map((audit: Audit) => (
                                    <TableRow key={audit.id}>
                                        <TableCell>{format(new Date(audit.dueDate), 'P', { locale })}</TableCell>
                                        <TableCell>{audit.category}</TableCell>
                                        <TableCell><Badge variant={audit.status === 'Completed' ? 'secondary' : 'default'}>{audit.status}</Badge></TableCell>
                                        <TableCell>{audit.product || 'N/A'}</TableCell>
                                        <TableCell>{audit.result || 'N/A'}</TableCell>
                                        <TableCell>{audit.responsible?.name || 'N/A'}</TableCell>
                                        <TableCell className="text-right">
                                            {/* Audit actions here */}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                 {(gauge.audits?.length === 0) && (
                                     <TableRow>
                                        <TableCell colSpan={7} className="text-center h-24">
                                           No special audits found for this gauge.
                                        </TableCell>
                                    </TableRow>
                                 )}
                            </TableBody>
                         </Table>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
      </main>

        <AddCalibrationRecordButton 
            gauge={gauge} 
            record={editingRecord}
            onRecordAdd={triggerRefresh}
            onRecordUpdate={triggerRefresh}
            open={isRecordFormOpen}
            onOpenChange={closeForm}
        />
    </div>
  );
}
