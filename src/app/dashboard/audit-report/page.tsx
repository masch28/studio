
'use client';

import { useEffect, useState } from 'react';
import {
  getAllGauges,
  getCompanyInfo,
  getPersonById,
} from '@/lib/actions';
import { Button } from '@/components/ui/button';
import {
  Printer,
  Loader2,
  ArrowLeft,
  FileCheck2,
  CheckCircle,
  CalendarClock,
  Wrench,
  Ban,
  AlertTriangle,
  PenSquare,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Gauge, CompanyInfo, Person } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';

type ReportData = {
  gauges: Gauge[];
  companyInfo: CompanyInfo | null;
  currentUser: Person | null;
  kpis: {
    availabilityRate: number;
    calibrationRate: number;
    totalGauges: number;
    activeGauges: number;
    availableGauges: number;
    okGauges: number;
  }
};

export default function AuditReportPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const reportDate = new Date();

  useEffect(() => {
    async function fetchData() {
      const [gauges, companyInfo, currentUser] = await Promise.all([
        getAllGauges(),
        getCompanyInfo(),
        getPersonById('person-1'), // Mock current user
      ]);

      const okGauges = gauges.filter((g) => g.status === 'OK');
      const availableGauges = gauges.filter(g => g.status === 'OK' || g.status === 'Due Soon');
      const activeGauges = gauges.filter(g => g.status !== 'Blocked' && g.status !== 'In Service');
      
      const availabilityRate = gauges.length > 0 ? (availableGauges.length / gauges.length) * 100 : 0;
      const calibrationRate = activeGauges.length > 0 ? (okGauges.length / activeGauges.length) * 100 : 0;

      setData({
        gauges,
        companyInfo,
        currentUser,
        kpis: {
            availabilityRate,
            calibrationRate,
            totalGauges: gauges.length,
            activeGauges: activeGauges.length,
            availableGauges: availableGauges.length,
            okGauges: okGauges.length
        }
      });
      setLoading(false);
    }
    fetchData();
  }, []);
  
  const handlePrint = () => {
    window.print();
  }

  if (loading || !data) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">Generating Audit Report...</span>
      </div>
    );
  }

  const { gauges, companyInfo, currentUser, kpis } = data;
  const overdueGauges = gauges.filter(g => g.status === 'Overdue');
  const dueSoonGauges = gauges.filter(g => g.status === 'Due Soon');
  const inServiceGauges = gauges.filter(g => g.status === 'In Service');
  const blockedGauges = gauges.filter(g => g.status === 'Blocked');

  return (
    <div className="bg-background audit-report-page">
      <div className="p-4 md:p-8 print:p-0 max-w-5xl mx-auto">
        <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
            <div className='flex items-center gap-4'>
                <Button variant="outline" size="icon" asChild>
                    <Link href="/dashboard/overview">
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Back</span>
                    </Link>
                </Button>
                 <h1 className="text-2xl font-bold tracking-tight">Audit Report</h1>
            </div>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                Print Report
            </Button>
        </header>

        <div className="prose dark:prose-invert max-w-none bg-card p-8 sm:p-12 rounded-lg shadow-sm print:shadow-none print:p-0 print:bg-transparent print:border-none">
            {/* --- Title Page --- */}
            <header className="not-prose text-center border-b pb-8 mb-12">
                <FileCheck2 className="h-16 w-16 mx-auto text-primary mb-4" />
                <h1 className="text-4xl font-bold tracking-tight text-foreground">ISO-Audit-Nachweisbericht</h1>
                <p className="mt-4 text-lg text-muted-foreground">Umfassende Dokumentation zur Prüfmittelüberwachung</p>
                <div className='mt-8 text-sm text-muted-foreground space-y-1'>
                    <p><strong>Datum:</strong> {format(reportDate, 'dd. MMMM yyyy, HH:mm', { locale })}</p>
                    <p><strong>Firma:</strong> {companyInfo?.name || 'N/A'}</p>
                    <p><strong>Verantwortlicher:</strong> {currentUser?.name || 'N/A'}</p>
                </div>
            </header>

            {/* --- 1. Executive Summary --- */}
            <section className="not-prose page-break-before">
                <h2 className="text-2xl font-semibold border-b pb-2 mb-6">1. Übersicht</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Kalibrierungs-Compliance</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">{kpis.calibrationRate.toFixed(1)} %</p>
                            <p className="text-muted-foreground">{kpis.okGauges} von {kpis.activeGauges} aktiven Prüfmitteln konform</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Verfügbarkeitsquote</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <p className="text-4xl font-bold">{kpis.availabilityRate.toFixed(1)} %</p>
                            <p className="text-muted-foreground">{kpis.availableGauges} von {kpis.totalGauges} Prüfmitteln einsatzbereit</p>
                        </CardContent>
                    </Card>
                </div>
            </section>

             {/* --- 2. Detaillierte Statusübersicht --- */}
            <section className="not-prose page-break-before">
                 <h2 className="text-2xl font-semibold border-b pb-2 mb-6">2. Detaillierte Statusübersicht</h2>

                 {/* Overdue Gauges */}
                 <Card className="mb-6">
                    <CardHeader>
                        <div className='flex items-center gap-3'>
                            <AlertTriangle className="h-6 w-6 text-destructive" />
                            <CardTitle>Überfällige Kalibrierungen ({overdueGauges.length})</CardTitle>
                        </div>
                        <CardDescription>Prüfmittel, deren Kalibrierfrist überschritten ist.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {overdueGauges.length > 0 ? (
                            <ul className="list-disc pl-5 space-y-2">
                                {overdueGauges.map(g => (
                                    <li key={g.id}>{g.name} ({g.itemNumber}): Fällig am {format(new Date(g.nextCalibrationDate), 'P', {locale})} ({Math.abs(differenceInDays(new Date(g.nextCalibrationDate), reportDate))} Tage überfällig)</li>
                                ))}
                            </ul>
                        ) : <p className="text-muted-foreground">Keine überfälligen Prüfmittel.</p>}
                    </CardContent>
                 </Card>
                 
                 {/* Upcoming Gauges */}
                 <Card className="mb-6">
                    <CardHeader>
                        <div className='flex items-center gap-3'>
                            <CalendarClock className="h-6 w-6 text-chart-4" />
                            <CardTitle>Anstehende Kalibrierungen ({dueSoonGauges.length})</CardTitle>
                        </div>
                        <CardDescription>Prüfmittel, die in den nächsten 30 Tagen zur Kalibrierung anstehen.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {dueSoonGauges.length > 0 ? (
                            <ul className="list-disc pl-5 space-y-2">
                                {dueSoonGauges.map(g => (
                                    <li key={g.id}>{g.name} ({g.itemNumber}): Fällig am {format(new Date(g.nextCalibrationDate), 'P', {locale})}</li>
                                ))}
                            </ul>
                        ) : <p className="text-muted-foreground">Keine anstehenden Kalibrierungen.</p>}
                    </CardContent>
                 </Card>

                {/* Availability Status */}
                 <h3 className="text-xl font-semibold mt-8 mb-4">Verfügbarkeitsstatus</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <Card>
                        <CardHeader>
                            <div className='flex items-center gap-3'>
                                <Wrench className="h-6 w-6 text-blue-500" />
                                <CardTitle>Im Service ({inServiceGauges.length})</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {inServiceGauges.length > 0 ? (
                                <ul className="list-disc pl-5 space-y-2">
                                    {inServiceGauges.map(g => (
                                        <li key={g.id}>{g.name} ({g.itemNumber}) - Rückgabe erwartet: {g.expectedReturnDate ? format(new Date(g.expectedReturnDate), 'P', {locale}) : 'N/A'}</li>
                                    ))}
                                </ul>
                            ) : <p className="text-muted-foreground">Keine Prüfmittel im Service.</p>}
                        </CardContent>
                     </Card>
                      <Card>
                        <CardHeader>
                            <div className='flex items-center gap-3'>
                                <Ban className="h-6 w-6 text-slate-500" />
                                <CardTitle>Gesperrt ({blockedGauges.length})</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent>
                             {blockedGauges.length > 0 ? (
                                <ul className="list-disc pl-5 space-y-2">
                                    {blockedGauges.map(g => (
                                        <li key={g.id}>{g.name} ({g.itemNumber}) - Grund: {g.blockReason || 'Kein Grund angegeben'}</li>
                                    ))}
                                </ul>
                            ) : <p className="text-muted-foreground">Keine gesperrten Prüfmittel.</p>}
                        </CardContent>
                     </Card>
                 </div>
            </section>

             {/* --- 3. Signature --- */}
            <section className="not-prose page-break-before">
                <h2 className="text-2xl font-semibold border-b pb-2 mb-12 flex items-center gap-3"><PenSquare /> Freigabe & Bestätigung</h2>
                <div className="grid grid-cols-2 gap-x-16 gap-y-8">
                    <div className="space-y-2">
                        <div className="border-b w-full h-12"></div>
                        <p className="text-sm text-center text-muted-foreground">Unterschrift (Qualitätsmanagement)</p>
                    </div>
                    <div className="space-y-2">
                        <div className="border-b w-full h-12"></div>
                        <p className="text-sm text-center text-muted-foreground">Datum</p>
                    </div>
                </div>
                 <div className="mt-12 text-sm text-muted-foreground">
                    <p>Hiermit wird bestätigt, dass die in diesem Bericht enthaltenen Informationen korrekt sind und die dokumentierten Maßnahmen zur Sicherstellung der Konformität geprüft und genehmigt wurden.</p>
                </div>
            </section>
            
            {/* Footer */}
            <footer className="not-prose text-center text-xs text-gray-500 pt-8 mt-12 border-t">
                ISO-Audit-Nachweisbericht - Generated by GaugeWise on {format(reportDate, 'PPP p', { locale })}
            </footer>
        </div>
      </div>
    </div>
  );
}
