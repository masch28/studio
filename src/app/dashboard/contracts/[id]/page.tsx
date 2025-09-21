
'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { format, addYears, differenceInDays, isBefore, isPast } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Building, Calendar, FileText, Banknote, HardHat, ChevronRight, History, Paperclip, FileArchive, Printer } from 'lucide-react';
import type { ServiceContract, ContractHistoryEntry } from '@/lib/types';
import { getServiceContractById } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { DeleteContractButton } from '@/components/delete-contract-button';
import { EditContractButton } from '@/components/edit-contract-button';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SidebarTrigger } from '@/components/ui/sidebar';


function HistoryDialog({ history, locale, disabled }: { history: ContractHistoryEntry[], locale: Locale, disabled: boolean }) {
    const { i18n } = useI18n();

    return (
        <Dialog>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <span>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="icon" disabled={disabled}>
                                    <History className="h-4 w-4" />
                                    <span className="sr-only">{i18n.viewHistory}</span>
                                </Button>
                            </DialogTrigger>
                        </span>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{disabled ? i18n.noHistoryAvailable : i18n.viewHistory}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>

            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{i18n.contractChangeHistory}</DialogTitle>
                </DialogHeader>
                 <ScrollArea className="h-96">
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{i18n.date}</TableHead>
                                <TableHead>{i18n.user}</TableHead>
                                <TableHead>{i18n.action}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {history.map(entry => (
                                <TableRow key={entry.id}>
                                    <TableCell>{format(new Date(entry.timestamp), 'P p', { locale })}</TableCell>
                                    <TableCell>{entry.user}</TableCell>
                                    <TableCell>{entry.action}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                 </ScrollArea>
            </DialogContent>
        </Dialog>
    )
}

export default function ContractDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [contract, setContract] = useState<ServiceContract | null>(null);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const { i18n, language } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  const locale = language === 'de' ? de : enUS;
  
  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const contractData = await getServiceContractById(params.id);
        if(!contractData) {
        notFound();
        }
        setContract(contractData);
        setLoading(false);
    }
    fetchData();
  }, [params.id, refreshKey]);

  if (loading || !contract) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const isExpired = !contract.autoRenews && contract.endDate && isPast(new Date(contract.endDate));
  const isExpiringSoon = !isExpired && !contract.autoRenews && contract.endDate && differenceInDays(new Date(contract.endDate), new Date()) < 120;
  
  const getEndDateDisplay = () => {
    if (contract.autoRenews) {
        const now = new Date();
        const startDate = new Date(contract.startDate);
        let nextRenewalDate = new Date(startDate);

        while (isBefore(nextRenewalDate, now)) {
          nextRenewalDate = addYears(nextRenewalDate, 1);
        }

        return `${format(nextRenewalDate, 'P', { locale })} (${i18n.autoRenews})`;
    }
    if (contract.endDate) {
      const formattedDate = format(new Date(contract.endDate), 'P', { locale });
      if (isExpired) {
          return `${formattedDate} (${i18n.expired})`;
      }
      if (isExpiringSoon) {
          return `${formattedDate} (${i18n.expiresSoon})`;
      }
      return formattedDate;
    }
    return 'N/A';
  };

  const hasHistory = contract.history && contract.history.length > 0;

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <Button variant="outline" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{i18n.contractPageTitle.replace('{contractId}', contract.contractId)}</h1>
                <p className="text-sm text-muted-foreground">{i18n.contractPageDescription}</p>
            </div>
        </div>
        {hasPermission('canManageContracts') && (
            <div className='flex items-center gap-2'>
                 <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="outline" size="icon" asChild>
                                <Link href={`/dashboard/contracts/${contract.id}/print`} target="_blank">
                                    <Printer className="h-4 w-4" />
                                    <span className="sr-only">Print Contract</span>
                                </Link>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Print Contract</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <HistoryDialog history={contract.history || []} locale={locale} disabled={!hasHistory} />
                <EditContractButton contract={contract} onContractUpdate={triggerRefresh} />
                <DeleteContractButton contractId={contract.id} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
            <Card>
                <CardHeader>
                    <CardTitle>{i18n.contractSummaryTitle}</CardTitle>
                    <CardDescription>{i18n.contractSummaryDescription}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">{i18n.contractId}</p>
                            <p className="font-medium">{contract.contractId}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <Building className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">{i18n.serviceProvider}</p>
                             {contract.serviceProvider ? (
                                <Link href={`/dashboard/service-providers/${contract.serviceProviderId}`} className="font-medium text-primary hover:underline">
                                    {contract.serviceProvider.name}
                                </Link>
                            ) : (
                                <p className="font-medium text-muted-foreground">N/A</p>
                            )}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                            <Calendar className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">{i18n.startDate}</p>
                                <p className="font-medium">{format(new Date(contract.startDate), 'P', { locale })}</p>
                            </div>
                        </div>
                         <div className={cn("flex items-center gap-4 p-3 bg-muted/50 rounded-lg", 
                            isExpiringSoon && "bg-amber-100 dark:bg-amber-900/40",
                            isExpired && "bg-destructive/10 dark:bg-destructive/20"
                         )}>
                            <Calendar className="h-5 w-5 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">{i18n.endDate}</p>
                                <p className={cn("font-medium", 
                                    isExpiringSoon && "text-amber-600 dark:text-amber-400",
                                    isExpired && "text-destructive"
                                )}>{getEndDateDisplay()}</p>
                            </div>
                        </div>
                    </div>
                     <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <Banknote className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">{i18n.cost}</p>
                            <p className="font-medium">
                                {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
                                    style: 'currency',
                                    currency: 'EUR',
                                }).format(contract.cost)}
                            </p>
                        </div>
                    </div>
                    {contract.notes && (
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground pl-1">{i18n.notes}</p>
                            <p className="text-sm p-3 bg-background rounded-lg border">{contract.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>{i18n.coveredGaugesTitle.replace('{count}', String(contract.gauges?.length ?? 0))}</CardTitle>
                    <CardDescription>{i18n.coveredGaugesDescription}</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <ul className="divide-y">
                        {contract.gauges?.map(gauge => (
                            <li key={gauge.id}>
                                 <Link href={`/dashboard/gauges/${gauge.id}`} className="block p-4 hover:bg-accent/50">
                                    <div className="flex items-center justify-between">
                                        <div className='flex items-center gap-3'>
                                            <HardHat className='h-6 w-6 text-muted-foreground' />
                                            <div>
                                                <p className="font-medium">{gauge.name}</p>
                                                <p className="text-sm text-muted-foreground">{gauge.itemNumber}</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                </Link>
                            </li>
                        ))}
                         {contract.gauges?.length === 0 && (
                            <p className="text-center text-muted-foreground py-8">No gauges are associated with this contract.</p>
                        )}
                    </ul>
                </CardContent>
            </Card>

             {contract.documents && contract.documents.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Dokumente</CardTitle>
                        <CardDescription>Zugehörige Vertragsdokumente.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-4">
                            {contract.documents.map((doc, index) => {
                                return (
                                    <li key={doc.url}>
                                        <a
                                            href={doc.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block p-3 -m-3 rounded-lg hover:bg-accent/50"
                                        >
                                            <div className="flex items-start gap-4">
                                                <FileArchive className="h-5 w-5 text-muted-foreground mt-1" />
                                                <div>
                                                    <span className="text-sm font-medium text-primary hover:underline">{doc.name}</span>
                                                    {doc.uploadedAt && (
                                                      <p className="text-xs text-muted-foreground">
                                                          Hochgeladen von {doc.uploadedBy} am {format(new Date(doc.uploadedAt), 'P', { locale })}
                                                      </p>
                                                    )}
                                                </div>
                                            </div>
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </CardContent>
                </Card>
            )}

       </main>
    </div>
  );
}
