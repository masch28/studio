

'use client';

import { getCorporationById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Mail, Phone, User, Home, Loader2, Info, Globe, Type, Banknote, FileArchive, Paperclip, Star, PlusCircle, Pencil, Trash2, MoreHorizontal, Printer, Hash, ShieldCheck, AlertTriangle, TrafficCone, Check, History } from 'lucide-react';
import { EditServiceProviderButton } from '@/components/edit-service-provider-button';
import { DeleteServiceProviderButton } from '@/components/delete-service-provider-button';
import type { Corporation, CorporationStatus, SupplierEvaluation, SupplierRating, SupplierCertificate, CertificateRelevance, CorporationHistoryEntry } from '@/lib/types';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { SupplierEvaluationForm } from '@/components/supplier-evaluation-form';
import { format, getYear } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { deleteSupplierEvaluationAction, deleteSupplierCertificateAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { SupplierPerformanceChart } from '@/components/supplier-performance-chart';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { SupplierCertificateForm } from '@/components/supplier-certificate-form';
import { CertificateReminderButton } from '@/components/certificate-reminder-button';
import { getCertificateStatus, calculateCertificateScore } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';


const StarDisplay = ({ score }: { score: number }) => {
  // Scale score from 1-10 to 1-5 for star display
  const scaledScore = score / 2;
  const fullStars = Math.floor(scaledScore);
  const halfStar = scaledScore % 1 >= 0.5;
  const emptyStars = Math.max(0, 5 - fullStars - (halfStar ? 1 : 0));

  return (
    <div className="flex items-center">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`full-${i}`} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
      ))}
      {halfStar && <Star key="half" className="h-4 w-4 text-yellow-400" style={{ clipPath: 'inset(0 50% 0 0)' }} />}
      {[...Array(emptyStars > 0 ? emptyStars : 0)].map((_, i) => (
        <Star key={`empty-${i}`} className="h-4 w-4 text-muted-foreground/30" />
      ))}
    </div>
  );
};

const RatingBadge = ({ rating }: { rating: SupplierRating }) => {
    const getVariant = () => {
        switch (rating) {
            case 'A': return 'secondary';
            case 'B': return 'default';
            case 'C': return 'destructive';
            default: return 'outline';
        }
    }
    return <Badge variant={getVariant()} className={cn(
        'text-lg',
        rating === 'A' && 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-200 dark:border-green-800',
        rating === 'B' && 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-800',
        rating === 'C' && 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-200 dark:border-red-800',
    )}>{rating}</Badge>
}

const RelevanceBadge = ({ relevance }: { relevance: CertificateRelevance }) => {
    const relevanceMap = {
        'High': { label: 'Hoch', className: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-200 dark:border-red-800' },
        'Medium': { label: 'Mittel', className: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-800' },
        'Low': { label: 'Niedrig', className: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-200 dark:border-green-800' },
    }
    const { label, className } = relevanceMap[relevance] || { label: relevance, className: '' };
    return <Badge variant="outline" className={cn(className)}>{label}</Badge>
}

function HistoryDialog({ history, locale, disabled }: { history: CorporationHistoryEntry[], locale: Locale, disabled: boolean }) {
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
                                    <span className="sr-only">Historie anzeigen</span>
                                </Button>
                            </DialogTrigger>
                        </span>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{disabled ? 'Kein Verlauf verfügbar' : 'Historie anzeigen'}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>

            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Änderungshistorie</DialogTitle>
                </DialogHeader>
                 <ScrollArea className="h-96">
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Datum</TableHead>
                                <TableHead>Benutzer</TableHead>
                                <TableHead>Aktion</TableHead>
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

export default function ServiceProviderDetailPage() {
  const params = useParams<{ id: string }>();
  const [corporation, setCorporation] = useState<Corporation | null>(null);
  const { hasPermission } = usePermissions();
  const { i18n, language } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [loading, setLoading] = useState(true);
  const [isEvalFormOpen, setIsEvalFormOpen] = useState(false);
  const [isCertFormOpen, setIsCertFormOpen] = useState(false);
  const [editingEvaluation, setEditingEvaluation] = useState<SupplierEvaluation | null>(null);
  const [editingCertificate, setEditingCertificate] = useState<SupplierCertificate | null>(null);
  const [deletingEvaluation, setDeletingEvaluation] = useState<SupplierEvaluation | null>(null);
  const [deletingCertificate, setDeletingCertificate] = useState<SupplierCertificate | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const corpData = await getCorporationById(params.id);
        if(!corpData) {
            notFound();
        }
        setCorporation(corpData);
        setLoading(false);
    }
    fetchData();
  }, [params.id, refreshKey]);

  const certificateScore = useMemo(() => {
    if (!corporation || !corporation.certificateRelevance || !corporation.certificates) {
      return 10;
    }
    return calculateCertificateScore(corporation.certificateRelevance, corporation.certificates);
  }, [corporation]);

  const handleEditEval = (evaluation: SupplierEvaluation) => {
    setEditingEvaluation(evaluation);
    setIsEvalFormOpen(true);
  };
  
  const handleAddNewEval = () => {
    setEditingEvaluation(null);
    setIsEvalFormOpen(true);
  };
  
  const handleEditCert = (certificate: SupplierCertificate) => {
    setEditingCertificate(certificate);
    setIsCertFormOpen(true);
  };

  const handleAddNewCert = () => {
    setEditingCertificate(null);
    setIsCertFormOpen(true);
  };


  const handleDeleteEval = async () => {
    if (!deletingEvaluation) return;
    setIsSubmitting(true);
    const result = await deleteSupplierEvaluationAction(corporation!.id, deletingEvaluation.id);
    if (result.success) {
        toast({ title: 'Bewertung gelöscht', description: 'Die Bewertung wurde erfolgreich entfernt.' });
        triggerRefresh();
    } else {
        toast({ variant: 'destructive', title: 'Fehler', description: result.message || 'Die Bewertung konnte nicht gelöscht werden.' });
    }
    setIsSubmitting(false);
    setDeletingEvaluation(null);
  }
  
  const handleDeleteCert = async () => {
    if (!deletingCertificate) return;
    setIsSubmitting(true);
    const result = await deleteSupplierCertificateAction(corporation!.id, deletingCertificate.id);
    if (result.success) {
      toast({ title: 'Zertifikat gelöscht', description: 'Das Zertifikat wurde erfolgreich entfernt.' });
      triggerRefresh();
    } else {
      toast({ variant: 'destructive', title: 'Fehler', description: result.message || 'Das Zertifikat konnte nicht gelöscht werden.' });
    }
    setIsSubmitting(false);
    setDeletingCertificate(null);
  }


  if (loading || !corporation) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const status = corporation.status as CorporationStatus;
  const variant = status === 'Active' ? 'secondary' : status === 'Inactive' ? 'outline' : 'default';
  const translatedStatus = i18n[status.toLowerCase() as keyof typeof i18n] || status;
  const translatedType = corporation.type ? (i18n[corporation.type.toLowerCase() as keyof typeof i18n] || corporation.type) : null;
  const canBeEvaluated = true; // corporation.type !== 'Kunde';
  const latestEvaluation = corporation.evaluations?.[0];
  const hasHistory = corporation.history && corporation.history.length > 0;
  
  const activeCertificates = (corporation.certificates || []).filter(c => c.status === 'active');
  const inactiveCertificates = (corporation.certificates || []).filter(c => c.status !== 'active');


  return (
    <>
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/service-providers">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Corporations</span>
                </Link>
            </Button>
            <div>
                <div className="flex items-center gap-3">
                    <h1 className="text-xl font-semibold tracking-tight">{corporation.name}</h1>
                    <Badge variant={variant}>{translatedStatus}</Badge>
                    {corporation.rating !== 'N/A' && <RatingBadge rating={corporation.rating} />}
                </div>
                <p className="text-sm text-muted-foreground">{i18n.corporationDetails}</p>
            </div>
        </div>
        {hasPermission('canManageServiceProviders') && (
            <div className='flex items-center gap-2'>
                 <HistoryDialog history={corporation.history || []} locale={locale} disabled={!hasHistory} />
                <Button variant="outline" asChild>
                    <Link href={`/dashboard/service-providers/${corporation.id}/scorecard`} target="_blank">
                        <Printer className="mr-2 h-4 w-4" />
                        Scorecard drucken
                    </Link>
                </Button>
                <EditServiceProviderButton serviceProvider={corporation} onActionSuccess={triggerRefresh} />
                <DeleteServiceProviderButton serviceProviderId={corporation.id} onActionSuccess={triggerRefresh} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-4 overflow-auto p-4 sm:p-6">
        <Accordion type="multiple" defaultValue={['item-1', 'item-4', 'item-2', 'item-3']} className="w-full space-y-4">
           <AccordionItem value="item-1" className="border-none">
                <Card>
                    <CardHeader>
                        <AccordionTrigger className="p-0 hover:no-underline">
                             <CardTitle>{i18n.contactInfo}</CardTitle>
                        </AccordionTrigger>
                        <CardDescription className="pt-2">{i18n.primaryContactAndLocation.replace('{corporationName}', corporation.name)}</CardDescription>
                    </CardHeader>
                    <AccordionContent>
                        <CardContent className="space-y-4">
                            {corporation.vendorNumber && (
                                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                    <Hash className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Kreditorennummer</p>
                                        <p className="font-medium">{corporation.vendorNumber}</p>
                                    </div>
                                </div>
                            )}
                            {corporation.type && translatedType && (
                                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                    <Type className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">{i18n.serviceProviderType}</p>
                                        <p className="font-medium">{translatedType}</p>
                                    </div>
                                </div>
                            )}
                            {corporation.type === 'Spedition' && corporation.standardInsuranceAmount && (
                                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                    <Banknote className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">{i18n.standardInsuranceAmount}</p>
                                        <p className="font-medium">
                                            {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
                                                style: 'currency',
                                                currency: 'EUR',
                                            }).format(corporation.standardInsuranceAmount)}
                                        </p>
                                    </div>
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {corporation.contactPerson && (
                                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                        <User className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="text-sm text-muted-foreground">Externer {i18n.contactPerson}</p>
                                            <p className="font-medium">{corporation.contactPerson}</p>
                                        </div>
                                    </div>
                                )}
                                {corporation.internalContact && (
                                     <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                        <User className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="text-sm text-muted-foreground">Interner Ansprechpartner</p>
                                            <p className="font-medium">{corporation.internalContact.name}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {corporation.email && (
                                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                        <Mail className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="text-sm text-muted-foreground">{i18n.emailAddress}</p>
                                            <a href={`mailto:${corporation.email}`} className="font-medium text-primary hover:underline">
                                                {corporation.email}
                                            </a>
                                        </div>
                                    </div>
                                )}
                                {corporation.website && (
                                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                        <Globe className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="text-sm text-muted-foreground">{i18n.website}</p>
                                            <a href={corporation.website} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                                                {corporation.website}
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </div>
                            {corporation.phone && (
                                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                    <Phone className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">{i18n.phoneNumber}</p>
                                        <p className="font-medium">{corporation.phone}</p>
                                    </div>
                                </div>
                            )}
                            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                                <Home className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">{i18n.address}</p>
                                    <address className="not-italic">
                                        <p className="font-medium">{corporation.address}</p>
                                        <p className="font-medium">{corporation.zip} {corporation.city}</p>
                                        {corporation.country && <p className="font-medium">{corporation.country}</p>}
                                    </address>
                                </div>
                            </div>
                            {corporation.notes && (
                                <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                                    <Info className="h-5 w-5 text-muted-foreground mt-1" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">{i18n.notes}</p>
                                        <p className="font-medium whitespace-pre-wrap">{corporation.notes}</p>
                                    </div>
                                </div>
                            )}
                            {corporation.accreditationUrl && (
                                <>
                                    <Separator />
                                    <div className="space-y-2">
                                        <p className="text-sm text-muted-foreground pl-1">Akkreditierungsurkunde</p>
                                        <Button variant="outline" asChild>
                                            <a href={corporation.accreditationUrl} target="_blank" rel="noopener noreferrer">
                                            <Paperclip className="mr-2 h-4 w-4" />
                                            {i18n.viewPDF}
                                            </a>
                                        </Button>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </AccordionContent>
                </Card>
           </AccordionItem>
           
           <AccordionItem value="item-4" className="border-none">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                         <AccordionTrigger className="p-0 hover:no-underline flex-1 text-left">
                            <CardTitle>Aktive Zertifikate ({activeCertificates.length})</CardTitle>
                        </AccordionTrigger>
                        <div className="flex items-center justify-center flex-1 text-center">
                            <CardDescription>Zertifikate-Score: <span className="font-bold text-foreground">{certificateScore.toFixed(2)} / 10.00</span></CardDescription>
                        </div>
                        <div className="flex items-center justify-end flex-1 gap-2 text-right">
                             {corporation.certificateRelevance && <><span className="text-sm text-muted-foreground">Relevanz:</span><RelevanceBadge relevance={corporation.certificateRelevance} /></>}
                            {hasPermission('canManageServiceProviders') && (
                                <Button onClick={(e) => { e.stopPropagation(); handleAddNewCert(); }} size="sm" className="ml-4 flex-shrink-0">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Zertifikat hinzufügen
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <AccordionContent>
                        <CardContent>
                            {activeCertificates.length > 0 ? (
                            <ul className="space-y-3">
                                {activeCertificates.sort((a, b) => a.type.localeCompare(b.type)).map(cert => {
                                    const { status, days } = getCertificateStatus(cert.expiryDate);
                                    const isExpired = status === 'expired';
                                    const isExpiringSoon = status === 'expiringSoon';

                                    return (
                                    <li key={cert.id} className={cn("p-3 border rounded-lg", 
                                        isExpired && 'bg-destructive/10 border-destructive/20',
                                        isExpiringSoon && 'bg-amber-500/10 border-amber-500/20'
                                    )}>
                                        <div className="flex items-start justify-between gap-4">
                                            <div className='flex items-start gap-3'>
                                                {isExpired || isExpiringSoon ? <AlertTriangle className={cn('h-6 w-6', isExpired ? 'text-destructive' : 'text-amber-500')} /> : <ShieldCheck className='h-6 w-6 text-primary' />}
                                                <div className="space-y-1">
                                                    <p className='font-semibold'>{cert.type} {cert.version && <span className="font-normal">(v{cert.version.toFixed(1)})</span>}</p>
                                                    <div className={cn('text-xs', 
                                                        isExpired ? 'text-destructive font-semibold' : 'text-muted-foreground',
                                                        isExpiringSoon ? 'text-amber-600 font-semibold' : 'text-muted-foreground'
                                                    )}>
                                                        Gültig bis: {format(new Date(cert.expiryDate), 'P', { locale })} 
                                                        {isExpired && ` (Seit ${days} Tagen abgelaufen)`}
                                                        {isExpiringSoon && ` (Läuft in ${days} Tagen ab)`}
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        Zertifizierer: {cert.certifyingBody || 'N/A'}
                                                    </p>
                                                     {cert.reminderSentAt && (
                                                        <p className="text-xs text-muted-foreground italic flex items-center gap-1">
                                                            <Check className="h-3 w-3 text-green-600" />
                                                            Erinnerung gesendet am {format(new Date(cert.reminderSentAt), 'P', { locale })}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                {(isExpired || isExpiringSoon) && <CertificateReminderButton corporation={corporation} certificate={cert} />}
                                                <Button variant="outline" size="sm" asChild>
                                                    <a href={cert.documentUrl} target="_blank" rel="noopener noreferrer">
                                                        <FileArchive className="mr-2 h-4 w-4" />
                                                        Anzeigen
                                                    </a>
                                                </Button>
                                                {hasPermission('canManageServiceProviders') && (
                                                    <>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditCert(cert)}>
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeletingCertificate(cert)}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                )})}
                            </ul>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <p>Für diesen Lieferanten wurden noch keine aktiven Zertifikate hinterlegt.</p>
                                </div>
                            )}
                            {inactiveCertificates.length > 0 && (
                                <Accordion type="single" collapsible className="w-full mt-4">
                                    <AccordionItem value="archived-certs" className="border-t">
                                        <AccordionTrigger className="text-sm font-medium text-muted-foreground">
                                            Archivierte (Ersetzte) Zertifikate anzeigen ({inactiveCertificates.length})
                                        </AccordionTrigger>
                                        <AccordionContent>
                                            <ul className="space-y-3 pt-2">
                                                {inactiveCertificates.sort((a,b) => new Date(b.replacedAt || 0).getTime() - new Date(a.replacedAt || 0).getTime()).map(cert => (
                                                    <li key={cert.id} className="p-3 border rounded-lg bg-muted/40">
                                                         <div className="flex items-start justify-between gap-4">
                                                            <div className="flex items-start gap-3">
                                                                <FileArchive className="h-6 w-6 text-muted-foreground" />
                                                                <div className="space-y-1">
                                                                    <p className="font-semibold text-muted-foreground">{cert.type} {cert.version && <span className="font-normal">(v{cert.version.toFixed(1)})</span>}</p>
                                                                    <div className="text-xs text-muted-foreground">
                                                                        {cert.replacedAt ? `Ersetzt am: ${format(new Date(cert.replacedAt), 'P', { locale })}` : 'Archiviert'}
                                                                        {cert.replacedBy && `, durch: ${cert.replacedBy}`}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                                <Button variant="outline" size="sm" asChild>
                                                                    <a href={cert.documentUrl} target="_blank" rel="noopener noreferrer">
                                                                        Anzeigen
                                                                    </a>
                                                                </Button>
                                                            </div>
                                                         </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            )}
                        </CardContent>
                    </AccordionContent>
                </Card>
            </AccordionItem>

           {canBeEvaluated && (
                <AccordionItem value="item-2" className="border-none">
                    <Card>
                         <CardHeader>
                            <AccordionTrigger className="p-0 hover:no-underline">
                                <CardTitle>Performance</CardTitle>
                            </AccordionTrigger>
                        </CardHeader>
                        <AccordionContent>
                            <CardContent className="space-y-6">
                                <SupplierPerformanceChart evaluations={corporation.evaluations || []} />
                                {latestEvaluation && (
                                    <div>
                                        <h4 className="font-semibold mb-2">Letzte Bewertung ({latestEvaluation.evaluationYear})</h4>
                                        <div className="p-4 border rounded-lg space-y-2">
                                            <div className="flex justify-between items-center"><span className="text-muted-foreground">Bewertungspunkte (Kriterien)</span><span className="font-medium">{latestEvaluation.evaluationScore.toFixed(2)} / 9.00</span></div>
                                            <div className="flex justify-between items-center"><span className="text-muted-foreground">Zertifikate-Score (gespeichert)</span><span className="font-medium">{latestEvaluation.certificateScore.toFixed(2)} / 1.00</span></div>
                                            <Separator />
                                            <div className="flex justify-between items-center"><span className="font-bold">Gesamtpunktzahl (gespeichert)</span><span className="font-bold text-lg">{latestEvaluation.overallScore.toFixed(2)} / 10.00</span></div>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </AccordionContent>
                    </Card>
                </AccordionItem>
           )}

            {canBeEvaluated && (
                <AccordionItem value="item-3" className="border-none">
                    <Card>
                        <CardHeader className="flex flex-row items-start justify-between">
                            <AccordionTrigger className="p-0 hover:no-underline flex-1 text-left">
                                <CardTitle>Bewertungshistorie</CardTitle>
                            </AccordionTrigger>
                            {hasPermission('canManageServiceProviders') && (
                                <Button onClick={(e) => { e.stopPropagation(); handleAddNewEval(); }} size="sm" className="ml-4 flex-shrink-0">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Bewertung hinzufügen
                                </Button>
                            )}
                        </CardHeader>
                        <AccordionContent>
                        <CardContent>
                            <div className="border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Jahr</TableHead>
                                            <TableHead className="text-right">Qualität</TableHead>
                                            <TableHead className="text-right">Lieferung</TableHead>
                                            <TableHead className="text-right">Preis</TableHead>
                                            <TableHead className="text-right">Service</TableHead>
                                            <TableHead className="text-right">Nachh.</TableHead>
                                            <TableHead className="text-right">LM</TableHead>
                                            <TableHead className="text-right">Zert.</TableHead>
                                            <TableHead className="text-right font-bold">Gesamt</TableHead>
                                            <TableHead className="text-right">Aktionen</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                    {(corporation.evaluations || []).length > 0 ? (
                                        corporation.evaluations.map(e => (
                                            <TableRow key={e.id}>
                                                <TableCell className="font-semibold">{e.evaluationYear}</TableCell>
                                                <TableCell className="text-right">{e.scores.quality}</TableCell>
                                                <TableCell className="text-right">{e.scores.delivery}</TableCell>
                                                <TableCell className="text-right">{e.scores.price}</TableCell>
                                                <TableCell className="text-right">{e.scores.service}</TableCell>
                                                <TableCell className="text-right">{e.scores.sustainability ?? 'N/A'}</TableCell>
                                                <TableCell className="text-right">{e.scores.foodSafety ?? 'N/A'}</TableCell>
                                                <TableCell className="text-right">{e.certificateScore.toFixed(0)}</TableCell>
                                                <TableCell className="text-right font-bold">{e.overallScore.toFixed(2)}</TableCell>
                                                <TableCell className="text-right">
                                                     {hasPermission('canManageServiceProviders') && (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent>
                                                                <DropdownMenuItem onSelect={() => handleEditEval(e)}>
                                                                    <Pencil className="mr-2 h-4 w-4" /> Bearbeiten
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem onSelect={() => setDeletingEvaluation(e)} className="text-destructive focus:text-destructive">
                                                                    <Trash2 className="mr-2 h-4 w-4" /> Löschen
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={10} className="text-center h-24 text-muted-foreground">
                                                Für diesen Lieferanten wurden noch keine Bewertungen abgegeben.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                        </AccordionContent>
                    </Card>
                </AccordionItem>
            )}
        </Accordion>
      </main>
    </div>
    {canBeEvaluated && (
        <SupplierEvaluationForm
            corporation={corporation}
            evaluation={editingEvaluation}
            open={isEvalFormOpen}
            onOpenChange={setIsEvalFormOpen}
            onSuccess={triggerRefresh}
        />
    )}
     <SupplierCertificateForm
        corporationId={corporation.id}
        certificate={editingCertificate}
        open={isCertFormOpen}
        onOpenChange={setIsCertFormOpen}
        onSuccess={triggerRefresh}
    />
     <AlertDialog open={!!deletingEvaluation} onOpenChange={(open) => !open && setDeletingEvaluation(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sind Sie sicher?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie diese Bewertung wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteEval} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90">
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : i18n.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
       <AlertDialog open={!!deletingCertificate} onOpenChange={(open) => !open && setDeletingCertificate(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sind Sie sicher?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie dieses Zertifikat wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCert} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90">
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : i18n.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
