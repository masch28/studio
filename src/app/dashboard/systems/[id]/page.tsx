

'use client';

import { getSystemById, getAllCorporations, getAllPeople } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Building, Calendar, HardHat, User, Loader2, Workflow, Clock, FileText, Bell, BellOff, ImageOff, Ban, Paperclip } from 'lucide-react';
import { format, add } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { PlantSystem, Corporation, Person, FrequencyOption } from '@/lib/types';
import { FREQUENCY_OPTIONS } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useEffect, useState, useCallback } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { EditSystemButton } from '@/components/edit-system-button';
import { DeleteSystemButton } from '@/components/delete-system-button';
import { SystemEmailNotificationButton } from '@/components/system-email-notification-button';
import { BlockSystemButton } from '@/components/block-system-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


export default function SystemDetailPage() {
  const { i18n, language } = useI18n();
  const params = useParams<{ id: string }>();
  const [system, setSystem] = useState<PlantSystem | null>(null);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const locale = language === 'de' ? de : enUS;
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
        if (!params.id) return;
        setLoading(true);
        try {
            const systemData = await getSystemById(params.id);
            if (!systemData) {
                notFound();
            }
            setSystem(systemData);
        } catch (e) {
            notFound();
        } finally {
            setLoading(false);
        }
    }
    fetchData();
  }, [params.id, refreshKey]);

  if (loading || !system) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const frequencyInDays = FREQUENCY_OPTIONS[system.inspectionInterval];
  const translatedFrequency = i18n[system.inspectionInterval.toLowerCase().replace('-', '') as keyof typeof i18n] || system.inspectionInterval;

  const renderPressureVesselInspections = () => {
    const inspections = system.pressureVesselInspections;
    if (!inspections) return null;

    const inspectionData = [
      { label: 'Äußere Prüfung', data: inspections.external, inspector: inspections.external?.inspector },
      { label: 'Innere Prüfung', data: inspections.internal, inspector: system.inspector },
      { label: 'Festigkeitsprüfung', data: inspections.strength, inspector: system.inspector },
    ];

    return (
      <div className="space-y-4">
        {inspectionData.map(item => {
          if (!item.data?.lastDate && !item.data?.interval) return null;
          
          const nextDate = item.data.lastDate && item.data.interval ? add(new Date(item.data.lastDate), { days: FREQUENCY_OPTIONS[item.data.interval] }) : null;
          
          return (
            <div key={item.label}>
              <p className="font-semibold">{item.label}</p>
              <div className="text-sm space-y-1 mt-1">
                {item.data.lastDate && <div className="flex justify-between"><span className="text-muted-foreground">Letzte</span><span>{format(new Date(item.data.lastDate), 'P', { locale })}</span></div>}
                {item.data.interval && <div className="flex justify-between"><span className="text-muted-foreground">Intervall</span><span>{i18n[(item.data.interval as string).toLowerCase().replace('-', '') as keyof typeof i18n] || item.data.interval}</span></div>}
                {nextDate && <div className="flex justify-between font-medium"><span className="text-muted-foreground">Nächste</span><span>{format(nextDate, 'P', { locale })}</span></div>}
                {item.inspector && <div className="flex justify-between items-start pt-1 mt-1 border-t"><span className="text-muted-foreground text-xs">Prüfer</span><span className="text-xs">{item.inspector.name}</span></div>}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
            <div className="flex items-center gap-4">
                <SidebarTrigger />
                <Button variant="outline" size="icon" asChild>
                    <Link href="/dashboard/systems">
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Zurück zum Anlageninventar</span>
                    </Link>
                </Button>
                <div>
                    <h1 className="text-xl font-semibold tracking-tight">{system.name}</h1>
                    <p className="text-sm text-muted-foreground">ID: {system.internalId}</p>
                </div>
            </div>
            {hasPermission('canCreateEditGauges') && (
                <div className='flex items-center gap-2'>
                    <EditSystemButton system={system} onSystemUpdate={triggerRefresh} />
                    <BlockSystemButton system={system} onActionSuccess={triggerRefresh} />
                    <DeleteSystemButton systemId={system.id} redirectOnDelete />
                </div>
            )}
        </header>

        <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
            {system.isBlocked && (
                <Alert variant="destructive">
                <Ban className="h-4 w-4" />
                <AlertTitle>{i18n.thisGaugeIsBlocked}{system.blockedDate && ` ${i18n.since} ${format(new Date(system.blockedDate), 'P', { locale })}`}</AlertTitle>
                <AlertDescription>
                    Diese Anlage ist derzeit außer Betrieb und kann nicht verwendet werden.
                    {system.blockReason && <p className="mt-2 font-semibold">{i18n.reason}: <span className="font-normal">{system.blockReason}</span></p>}
                </AlertDescription>
                </Alert>
            )}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Anlagenbild</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <div className="aspect-[4/3] relative w-full">
                                {system.imageUrl ? (
                                    <Image
                                        src={system.imageUrl}
                                        alt={system.name}
                                        fill
                                        className="rounded-md object-contain"
                                        data-ai-hint="industrial machine"
                                    />
                                ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center rounded-md border-2 border-dashed bg-muted">
                                        <ImageOff className="h-10 w-10 text-muted-foreground" />
                                        <p className="mt-2 text-sm text-muted-foreground">Keine Abbildung vorhanden</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                     {system.systemDocuments && system.systemDocuments.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Anlagendokumente</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {system.systemDocuments.map(doc => (
                                    <Button key={doc.url} variant="outline" asChild className="w-full justify-start">
                                        <a href={doc.url} target="_blank" rel="noopener noreferrer">
                                            <Paperclip className="mr-2 h-4 w-4" />
                                            <span className="truncate">{doc.name}</span>
                                        </a>
                                    </Button>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </div>
                
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Details</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 text-sm">
                            <div className="flex justify-between"><span className="text-muted-foreground">Anlagentyp</span><span className="font-semibold">{system.type}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">Standort</span><span>{system.location}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">Hersteller</span><span>{system.manufacturer}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">Hersteller-ID</span><span>{system.manufacturerId || 'N/A'}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">Betreiber</span><span>{system.operator}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">Baujahr</span><span>{system.constructionYear || 'N/A'}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">Inbetriebnahme</span><span>{system.commissioningDate ? format(new Date(system.commissioningDate), 'P', { locale }) : 'N/A'}</span></div>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-6">
                    <Card className="flex flex-col">
                        <CardHeader>
                            <CardTitle>Prüfstatus</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 text-sm flex-grow">
                            <div className="flex justify-between items-center"><span className="text-muted-foreground">Status</span><GaugeStatusBadge status={system.status} /></div>
                            
                            {system.type === 'Druckbehälter' ? (
                                renderPressureVesselInspections()
                            ) : (
                                <>
                                <div className="flex justify-between"><span className="text-muted-foreground">Letzte Prüfung</span><span>{format(new Date(system.lastInspectionDate), 'P', { locale })}</span></div>
                                 {system.lastInspectionResult && (
                                  <div className="flex justify-between"><span className="text-muted-foreground">Ergebnis</span><span className="font-semibold">{system.lastInspectionResult}</span></div>
                                )}
                                <div className="flex justify-between"><span className="text-muted-foreground">Nächste Prüfung</span><span>{format(new Date(system.nextInspectionDate), 'P', { locale })}</span></div>
                                <div className="flex justify-between"><span className="text-muted-foreground">Prüfintervall</span><span>{translatedFrequency} ({frequencyInDays} {i18n.days})</span></div>
                                </>
                            )}
                           
                            <div className="flex justify-between"><span className="text-muted-foreground">Prüftyp</span><span>{system.inspectionType}</span></div>
                            <div className="flex justify-between items-start"><span className="text-muted-foreground flex items-center gap-2"><Workflow className="h-4 w-4" /> Prüfart</span><span className="text-right">{system.inspectionMethod || 'N/A'}</span></div>
                            <div className="flex justify-between items-start"><span className="text-muted-foreground flex items-center gap-2"><User className="h-4 w-4" /> Verantwortlich</span><span className="text-right">{system.responsible?.name || 'N/A'}</span></div>
                             {system.type !== 'Druckbehälter' && <div className="flex justify-between items-start"><span className="text-muted-foreground flex items-center gap-2"><HardHat className="h-4 w-4" /> Prüfer</span><span className="text-right">{system.inspector?.name || 'N/A'}</span></div>}
                             {system.inspectionDocumentUrl && (
                                <div className="flex justify-between items-start pt-2 border-t"><span className="text-muted-foreground flex items-center gap-2"><Paperclip className="h-4 w-4" /> Prüfdokument</span>
                                <Button variant="link" asChild className="p-0 h-auto">
                                    <a href={system.inspectionDocumentUrl} target="_blank" rel="noopener noreferrer">Dokument anzeigen</a>
                                </Button>
                                </div>
                            )}
                            {(system.status === 'Overdue' || system.status === 'Due Soon') && !system.isBlocked && (
                            <div className="flex justify-between items-center border-t pt-4 mt-2">
                                <span className="text-muted-foreground">{i18n.notificationsSent}</span>
                                <span className='flex items-center gap-2'>
                                {system.notificationsSent > 0 ? (
                                    <>
                                    <Bell className="h-5 w-5 text-chart-2" />
                                    <span>{system.notificationsSent}</span>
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
                          {(system.status === 'Overdue' || system.status === 'Due Soon') && !system.isBlocked && (
                            <CardFooter>
                                <SystemEmailNotificationButton system={system} onActionSuccess={triggerRefresh} />
                            </CardFooter>
                        )}
                    </Card>
                </div>
            </div>
             {system.notes && (
                <Card>
                    <CardHeader><CardTitle>Notizen</CardTitle></CardHeader>
                    <CardContent><p className="whitespace-pre-wrap">{system.notes}</p></CardContent>
                </Card>
             )}
        </main>
    </div>
  );
}
