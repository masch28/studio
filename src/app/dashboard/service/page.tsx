
'use client';

import { useEffect, useState } from 'react';
import { getAllGauges } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Wrench, Loader2, Printer, Truck, Pencil } from 'lucide-react';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { AddTrackingNumberForm } from '@/components/add-tracking-number-form';
import { useRefresh } from '@/hooks/use-refresh';
import { TrackingInfoDialog } from '@/components/tracking-info-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function ServicePage() {
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const router = useRouter();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [selectedGauge, setSelectedGauge] = useState<Gauge | null>(null);
  const [trackingDialogData, setTrackingDialogData] = useState<{ open: boolean; trackingNumber: string; carrier: string }>({ open: false, trackingNumber: '', carrier: 'FedEx' });

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const data = await getAllGauges();
        const serviceGauges = data.filter(g => g.status === 'In Service');
        setGauges(serviceGauges);
        setLoading(false);
    }
    fetchData();
  }, [refreshKey]);
  
  const handleRowClick = (id: string) => {
    router.push(`/dashboard/gauges/${id}`);
  };

  const getReplacementInfo = (gauge: Gauge) => {
    if (gauge.replacementGaugeId === 'provider-replacement') {
        return i18n.providedByProvider;
    }
    if (gauge.replacementGauge) {
        return (
             <div>
                <div className="font-medium">{gauge.replacementGauge.name}</div>
                <div className="text-sm text-muted-foreground">{gauge.replacementGauge.itemNumber}</div>
            </div>
        )
    }
    return i18n.none;
  }
  
  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-3">
            <SidebarTrigger />
            <Wrench className='h-6 w-6' />
            <h1 className="text-xl font-semibold">{i18n.gaugesOutForService}</h1>
        </div>
        <Button variant="outline" asChild>
            <Link href="/dashboard/service/print" target="_blank">
                <Printer className="mr-2 h-4 w-4" />
                {i18n.printList}
            </Link>
        </Button>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
             <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        ) : (
         <Card className="overflow-auto">
            <CardHeader>
                <CardTitle>{i18n.serviceOverview}</CardTitle>
                <CardDescription>{i18n.serviceOverviewDescription}</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>{i18n.gauge}</TableHead>
                    <TableHead>{i18n.serviceProvider}</TableHead>
                    <TableHead>{i18n.sentDate}</TableHead>
                    <TableHead>{i18n.expectedReturn}</TableHead>
                    <TableHead>{i18n.trackingNumber}</TableHead>
                    <TableHead>{i18n.replacementGauge}</TableHead>
                    <TableHead className="text-right">{i18n.actions}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {gauges.length > 0 ? (
                    gauges.map((gauge) => {
                        const isReturnDateOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < new Date() && !isToday(new Date(gauge.expectedReturnDate));
                        return (
                            <TableRow 
                                key={gauge.id}
                                onClick={() => handleRowClick(gauge.id)}
                                className={cn(
                                    "cursor-pointer hover:bg-accent/50",
                                    isReturnDateOverdue && "bg-destructive/10 hover:bg-destructive/20 text-destructive"
                                    )}
                            >
                            <TableCell>
                                <div className="font-medium">{gauge.name}</div>
                                <div className="text-sm text-muted-foreground">{gauge.itemNumber}</div>
                            </TableCell>
                            <TableCell>{gauge.serviceProvider?.name ?? 'N/A'}</TableCell>
                            <TableCell>{gauge.sentForServiceDate ? format(new Date(gauge.sentForServiceDate), 'PPP', { locale }) : 'N/A'}</TableCell>
                            <TableCell className={cn(isReturnDateOverdue && "font-bold")}>
                                {gauge.expectedReturnDate ? format(new Date(gauge.expectedReturnDate), 'PPP', { locale }) : 'N/A'}
                                {isReturnDateOverdue && (
                                    <div className="text-xs font-normal">
                                        ({differenceInDays(new Date(), new Date(gauge.expectedReturnDate!))} {i18n.daysOverdue})
                                    </div>
                                )}
                            </TableCell>
                            <TableCell>
                                {gauge.trackingNumber ? (
                                    <Button
                                    variant="link"
                                    className="p-0 h-auto font-mono"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setTrackingDialogData({ open: true, trackingNumber: gauge.trackingNumber!, carrier: gauge.preferredCarrier?.name ?? 'FedEx' });
                                    }}
                                    >
                                    <Truck className="mr-2 h-4 w-4" />
                                    {gauge.trackingNumber}
                                    </Button>
                                ) : 'N/A'}
                            </TableCell>
                            <TableCell>
                            {getReplacementInfo(gauge)}
                            </TableCell>
                             <TableCell className="text-right">
                                {gauge.trackingNumber ? (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedGauge(gauge);
                                                    }}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                    <span className="sr-only">Bearbeiten</span>
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Bearbeiten</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                ) : (
                                    <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedGauge(gauge);
                                        }}
                                    >
                                        {i18n.addTrackingNumber}
                                    </Button>
                                )}
                            </TableCell>
                            </TableRow>
                        )
                    })
                    ) : (
                    <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                        {i18n.noGaugesInService}
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
                </Table>
            </CardContent>
         </Card>
        )}
      </main>
    </div>
    {selectedGauge && (
        <AddTrackingNumberForm 
            gauge={selectedGauge}
            open={!!selectedGauge}
            onOpenChange={(isOpen) => {
                if(!isOpen) setSelectedGauge(null);
            }}
            onSuccess={triggerRefresh}
        />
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
