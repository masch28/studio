
'use client';
import { getGaugeById, getCompanyInfo, getAllCorporations, getAllGauges } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, XCircle, Bell, BellOff, Building, PlusCircle, Paperclip, Printer, Ban, QrCode, Wrench, AlertTriangle, FileText, ChevronRight, Calendar, Banknote, Loader2, Pencil, MoreHorizontal, ClipboardCheck, Ship, Truck, History } from 'lucide-react';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { EditGaugeButton } from '@/components/edit-gauge-button';
import { DeleteGaugeButton } from '@/components/delete-gauge-button';
import { EmailNotificationButton } from '@/components/email-notification-button';
import { FREQUENCY_OPTIONS, Gauge, Audit, CompanyInfo, Corporation } from '@/lib/types';
import { AddCalibrationRecordButton } from '@/components/add-calibration-record-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { DeleteCalibrationRecordButton } from '@/components/delete-calibration-record-button';
import { useI18n } from '@/hooks/use-i18n';
import { useEffect, useState, useCallback } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { ManageServiceButton } from '@/components/manage-service-button';
import { BlockGaugeButton } from '@/components/block-gauge-button';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import QRCode from 'react-qr-code';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ServiceHistoryCard } from '@/components/service-history-card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { TrackingInfoDialog } from '@/components/tracking-info-dialog';


export default function GaugeDetailPage() {
  const { i18n, language } = useI18n();
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const { hasPermission } = usePermissions();
  const locale = language === 'de' ? de : enUS;
  const { refreshKey, triggerRefresh } = useRefresh();
  const [qrUrl, setQrUrl] = useState('');
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [trackingDialogData, setTrackingDialogData] = useState<{ open: boolean; trackingNumber: string; carrier: string }>({ open: false, trackingNumber: '', carrier: 'FedEx' });
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [availableGauges, setAvailableGauges] = useState<Gauge[]>([]);


  const fetchGaugeData = useCallback(async () => {
    setLoading(true);
    try {
        const [gaugeData, companyInfoData, corpData, allGaugesData] = await Promise.all([
          getGaugeById(params.id),
          getCompanyInfo(),
          getAllCorporations(),
          getAllGauges(),
        ]);
        if (!gaugeData) {
          notFound();
        }
        setGauge(gaugeData);
        setCompanyInfo(companyInfoData);
        setCorporations(corpData);
        setAvailableGauges(allGaugesData.filter(g => g.id !== gaugeData.id && g.status !== 'Blocked' && g.status !== 'In Service'));
    } catch (e) {
        notFound();
    } finally {
        setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchGaugeData();
  }, [params.id, refreshKey, fetchGaugeData]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
        const url = window.location.origin + `/dashboard/gauges/${params.id}`;
        setQrUrl(url);
    }
  }, [params.id]);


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
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const frequencyInDays = FREQUENCY_OPTIONS[gauge.calibrationFrequency];
  
  const gaugeTypeKey = (gauge.type.replace(/\\s+/g, '') as string).toLowerCase() as keyof typeof i18n;
  const translatedType = i18n[gaugeTypeKey] || gauge.type;

  const frequencyKey = gauge.calibrationFrequency.toLowerCase().replace('-', '') as keyof typeof i18n;
  const translatedFrequency = i18n[frequencyKey] || gauge.calibrationFrequency;

  const isReturnDateOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < new Date() && !isToday(new Date(gauge.expectedReturnDate));
  
  const imageUrl = gauge.imageUrl || companyInfo?.defaultGaugeImageUrl || "https://picsum.photos/600/400";


  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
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
                <Link href={`/dashboard/gauges/${gauge.id}/report`} target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.printReport}
                </Link>
            </Button>
             {gauge.serviceHistory && gauge.serviceHistory.length > 0 && (
                <Button variant="outline" size="icon" onClick={() => setIsHistoryDialogOpen(true)}>
                    <History className="h-4 w-4" />
                    <span className="sr-only">Service-Verlauf anzeigen</span>
                </Button>
            )}
            {hasPermission('canBlockGauges') && <ManageServiceButton gauge={gauge} corporations={corporations} availableGauges={availableGauges} onActionSuccess={triggerRefresh} />}
            {hasPermission('canCreateEditGauges') && <EditGaugeButton gauge={gauge} onGaugeUpdate={triggerRefresh} />}
            {hasPermission('canBlockGauges') && <BlockGaugeButton gauge={gauge} onActionSuccess={triggerRefresh} />}
            {hasPermission('canDeleteGauges') && <DeleteGaugeButton gaugeId={gauge.id} />}
        </div>
      </header>
      
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        {gauge.isBlocked && (
            <Alert variant="destructive">
            <Ban className="h-4 w-4" />
            <AlertTitle>{i18n.thisGaugeIsBlocked}{gauge.blockedDate && ` ${i18n.since} ${format(new Date(gauge.blockedDate), 'P', { locale })}`}</AlertTitle>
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
                    {isReturnDateOverdue ? i18n.returnOverdue : i18n.inservice}
                </AlertTitle>
                <AlertDescription className={cn(
                     isReturnDateOverdue 
                     ? 'text-amber-700 dark:text-amber-300/80'
                     : 'text-blue-700 dark:text-blue-300/80'
                )}>
                    {i18n.gaugeSentTo.replace('{date}', format(new Date(gauge.sentForServiceDate!), 'P', { locale })).replace('{provider}', gauge.serviceProvider.name)}
                    {gauge.expectedReturnDate && ` ${i18n.returnExpectedOn.replace('{date}', format(new Date(gauge.expectedReturnDate), 'P', { locale }))}`}
                    {isReturnDateOverdue && ` ${i18n.daysOverdueMsg.replace('{days}', differenceInDays(new Date(), new Date(gauge.expectedReturnDate!)).toString())}`}
                    {gauge.replacementGaugeId === 'provider-replacement' && ` ${i18n.replacementProvidedByProvider}`}
                    {gauge.replacementGauge && ` ${i18n.temporarilyReplacedBy.replace('{name}', gauge.replacementGauge.name).replace('{itemNumber}', gauge.replacementGauge.itemNumber)}`}
                    {gauge.trackingNumber && 
                        <div className="mt-1 flex items-center gap-2">
                        {i18n.trackingNumber}:
                        <Button
                            variant="link"
                            className="p-0 h-auto font-mono"
                            onClick={() => setTrackingDialogData({ open: true, trackingNumber: gauge.trackingNumber!, carrier: gauge.preferredCarrier?.name ?? 'FedEx' })}
                        >
                            <Truck className="mr-2 h-4 w-4" />
                            {gauge.trackingNumber}
                        </Button>
                        </div>
                    }
                     <Button variant="outline" size="sm" asChild className="ml-4 mt-2">
                        <Link href={`/dashboard/gauges/${gauge.id}/delivery-note`} target="_blank">
                            <Printer className="mr-2 h-3 w-3" />
                            Lieferschein drucken
                        </Link>
                    </Button>
                </AlertDescription>
            </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-3">
             <div className="md:col-span-1 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>{i18n.gaugeImage}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="aspect-[4/3] relative w-full max-w-[200px] mx-auto">
                            <Image 
                                src={imageUrl}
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
                        <CardTitle>QR Code</CardTitle>
                        <CardDescription>Scannen, um diese Seite zu öffnen.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center items-center p-4">
                        {qrUrl ? (
                            <div className="bg-white p-2 rounded-md max-w-[100px]">
                                <QRCode value={qrUrl} size={128} style={{ height: "auto", maxWidth: "100%", width: "100%" }} />
                            </div>
                        ) : (
                            <div className="w-24 h-24 bg-muted rounded-md animate-pulse" />
                        )}
                    </CardContent>
                    <CardFooter>
                         <Button variant="outline" className="w-full" asChild>
                            <Link href={`/dashboard/gauges/${gauge.id}/label`} target="_blank">
                                <QrCode className="mr-2 h-4 w-4" />
                                {i18n.printLabel}
                            </Link>
                        </Button>
                    </CardFooter>
                </Card>
            </div>
            <div className="md:col-span-2">
                 <div className="grid gap-6 md:grid-cols-2">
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
                        {gauge.releaseStatus && (
                            <div className="flex justify-between items-center border-t pt-4">
                                <span className="text-muted-foreground flex items-center gap-2"><ClipboardCheck className="h-4 w-4" /> Freigabestatus</span>
                                <span className="font-semibold">{gauge.releaseStatus}</span>
                            </div>
                        )}
                        {gauge.purchaseDate && (
                            <div className="flex justify-between items-center border-t pt-4">
                                <span className="text-muted-foreground flex items-center gap-2"><Calendar className="h-4 w-4" /> {i18n.dateOfPurchase}</span>
                                <span>{format(new Date(gauge.purchaseDate), 'P', { locale })}</span>
                            </div>
                        )}
                        {gauge.acquisitionCost && (
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground flex items-center gap-2"><Banknote className="h-4 w-4" /> {i18n.acquisitionCost}</span>
                                <span>
                                    {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
                                        style: 'currency',
                                        currency: 'EUR',
                                    }).format(gauge.acquisitionCost)}
                                </span>
                            </div>
                        )}
                        {gauge.transportRegulations && (
                            <div className="space-y-2 border-t pt-4">
                                <span className="text-muted-foreground flex items-center gap-2"><Ship className="h-4 w-4" /> Transportvorschriften</span>
                                <p className="text-sm p-3 bg-muted/50 rounded-lg">{gauge.transportRegulations}</p>
                            </div>
                        )}
                         {gauge.preferredCarrier && (
                            <div className="space-y-2 border-t pt-4">
                                <span className="text-muted-foreground flex items-center gap-2"><Truck className="h-4 w-4" /> {i18n.preferredCarrier}</span>
                                <p className="text-sm font-semibold">{gauge.preferredCarrier.name}</p>
                            </div>
                        )}
                        {gauge.serviceContract && (
                            <>
                                <Separator className="my-2" />
                                <div className="space-y-2">
                                    <span className="text-muted-foreground">{i18n.serviceContract}</span>
                                    <Link href={`/dashboard/contracts/${gauge.serviceContract.id}`} className="block -m-3 p-3 hover:bg-accent/50 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <FileText className="h-5 w-5 text-muted-foreground" />
                                                <div>
                                                    <p className="font-medium">{gauge.serviceContract.contractId}</p>
                                                    {gauge.serviceContract.serviceProvider && (
                                                        <p className="text-xs text-muted-foreground">{gauge.serviceContract.serviceProvider.name}</p>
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
                                <span className="text-muted-foreground flex items-center gap-2"><FileText className="h-4 w-4" /> {i18n.method}</span>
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
            </div>

        </div>
        
        <Card>
            <CardHeader className='flex-row items-center justify-between'>
                <div>
                    <CardTitle>{i18n.calibrationHistory}</CardTitle>
                    <CardDescription>{i18n.calibrationHistoryDescription}</CardDescription>
                </div>
                 {hasPermission('canAddCalibrationRecords') && 
                    <AddCalibrationRecordButton 
                        gauge={gauge} 
                        onRecordAdd={triggerRefresh} 
                        onOpenChange={setIsRecordFormOpen}
                    />
                }
            </CardHeader>
            <CardContent>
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
                            onDoubleClick={() => handleEditClick(record)} 
                            className={cn(hasPermission('canAddCalibrationRecords') && "cursor-pointer hover:bg-accent/50")}
                        >
                        <TableCell>{format(new Date(record.date), 'P', { locale })}</TableCell>
                        <TableCell>{record.technician}</TableCell>
                        <TableCell>{i18n[record.type.toLowerCase() as keyof typeof i18n]}</TableCell>
                        <TableCell className="text-right">{record.asFound !== null && record.asFound !== undefined ? record.asFound.toFixed(4) : 'N/A'}</TableCell>
                        <TableCell className="text-right">{record.asLeft !== null && record.asLeft !== undefined ? record.asLeft.toFixed(4) : 'N/A'}</TableCell>
                        <TableCell className="text-center">
                             {record.isOOT === null || record.isOOT === undefined ? 'N/A' : (
                                record.isOOT ? (
                                    <XCircle className="h-5 w-5 text-destructive inline-block" />
                                ) : (
                                    <CheckCircle className="h-5 w-5 text-chart-2 inline-block" />
                                )
                            )}
                        </TableCell>
                        <TableCell>{record.notes ?? 'N/A'}</TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                            {record.certificateUrl ? (
                            <Button variant="ghost" size="sm" asChild>
                                <a href={record.certificateUrl} target="_blank" rel="noopener noreferrer">
                                <Paperclip className="mr-2 h-3 w-3" />
                                {i18n.viewPDF}
                                </a>
                            </Button>
                            ) : i18n.none}
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Aktionen für den Datensatz vom ${format(new Date(record.date), 'P', { locale })}`}>
                                        <span className="sr-only">Open menu</span>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                                    <DropdownMenuItem asChild>
                                        <Link href={`/dashboard/gauges/${gauge.id}/history/${record.id}/report`}>
                                            <Printer className="mr-2 h-4 w-4" />
                                            <span>{i18n.printReport}</span>
                                        </Link>
                                    </DropdownMenuItem>
                                    {hasPermission('canAddCalibrationRecords') && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem onSelect={() => handleEditClick(record)}>
                                                <Pencil className="mr-2 h-4 w-4" />
                                                <span>{i18n.edit}</span>
                                            </DropdownMenuItem>
                                            <DeleteCalibrationRecordButton 
                                                gaugeId={gauge.id} 
                                                recordId={record.id} 
                                                onRecordDelete={triggerRefresh} 
                                                asMenuItem
                                            />
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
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
    {gauge.serviceHistory && gauge.serviceHistory.length > 0 && (
        <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Service-Verlauf für {gauge.name}</DialogTitle>
                    <DialogDescription>
                        Eine chronologische Aufzeichnung aller servicebezogenen Aktivitäten.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <ServiceHistoryCard serviceHistory={gauge.serviceHistory} />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button>Schließen</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )}
     <TrackingInfoDialog
        open={trackingDialogData.open}
        onOpenChange={(isOpen) => setTrackingDialogData(prev => ({ ...prev, open: isOpen }))}
        trackingNumber={trackingDialogData.trackingNumber}
        carrier={trackingDialogData.carrier}
      />
    </>
  );
}
