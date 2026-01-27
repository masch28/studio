
'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Calendar, User, Users, ClipboardCheck, AlertTriangle, CheckCircle, Camera, Printer } from 'lucide-react';
import type { Begehung, Punkt, Massnahme, CompanyInfo } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import Image from 'next/image';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { getCompanyInfo } from '@/lib/actions';

export default function BegehungReportPage() {
  const params = useParams<{ id: string }>();
  const db = useFirestore();
  const { data: begehung, loading: begehungLoading } = useDoc<Begehung>(db ? doc(db, 'begehungen', params.id) : null);
  
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [companyInfoLoading, setCompanyInfoLoading] = useState(true);
  
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  
  const loading = begehungLoading || companyInfoLoading;

  useEffect(() => {
    async function fetchData() {
      const companyInfoData = await getCompanyInfo();
      setCompanyInfo(companyInfoData);
      setCompanyInfoLoading(false);
    }
    fetchData();
  }, []);
  
   useEffect(() => {
    if (!begehungLoading && !begehung) {
      notFound();
    }
  }, [begehung, begehungLoading]);

  const handlePrint = () => {
    window.print();
  };

  if (loading || !begehung) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-muted">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">Lade Bericht...</span>
      </div>
    );
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
          }
          .no-break-inside {
            break-inside: avoid;
          }
        }
      `}</style>
      <div className="bg-muted p-4 md:p-8 print:bg-transparent">
        <header className="mx-auto mb-8 flex max-w-4xl items-center justify-between gap-4 print:hidden">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" asChild>
                    <Link href={`/dashboard/begehungen/${begehung.id}`}>
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Zurück</span>
                    </Link>
                </Button>
                <h1 className="text-2xl font-bold tracking-tight">Druckvorschau: Begehungsprotokoll</h1>
            </div>
          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Drucken
          </Button>
        </header>

        <div className="prose prose-sm dark:prose-invert mx-auto max-w-4xl rounded-lg bg-card p-8 shadow-sm print:p-0 print:shadow-none print:prose-base">
          <header className="not-prose border-b pb-4 mb-8">
             <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold">Begehungsprotokoll: {begehung.title}</h1>
                    <div className="text-sm text-muted-foreground mt-2">
                        <p>Datum: {format(new Date(begehung.date), 'P', { locale })}</p>
                        <p>Prüfer: {begehung.inspectorName}</p>
                    </div>
                </div>
                {companyInfo?.logoUrl && (
                    <div className="relative h-16 w-32">
                        <Image src={companyInfo.logoUrl} alt={`${companyInfo.name} Logo`} fill className="object-contain" />
                    </div>
                )}
            </div>
            {begehung.participants && begehung.participants.length > 0 && (
              <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>Teilnehmer: {begehung.participants.join(', ')}</span>
              </div>
            )}
          </header>

          <main className="space-y-6">
            {(begehung.punkte || []).map((punkt, index) => (
              <div key={punkt.id} className="rounded-lg border bg-background p-4 not-prose no-break-inside">
                <div className="flex items-start justify-between">
                  <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
                    {punkt.status === 'OK' ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                    )}
                    Punkt #{index + 1}: {punkt.status}
                  </h3>
                </div>
                <p className="text-muted-foreground">{punkt.description}</p>
                
                {punkt.status === 'Nicht OK' && punkt.bemerkung && (
                    <div className="mt-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        <p className="font-semibold">Bemerkung:</p>
                        <p>{punkt.bemerkung}</p>
                    </div>
                )}
                
                {punkt.massnahmen && punkt.massnahmen.length > 0 && (
                    <div className="mt-4">
                        <h4 className="font-semibold">Maßnahmen:</h4>
                        <ul className="mt-2 list-none space-y-2 pl-0">
                        {punkt.massnahmen.map((massnahme, massnahmeIndex) => (
                            <li key={massnahme.id || `m-${massnahmeIndex}`} className="rounded-md border bg-muted/50 p-3 text-sm">
                                <p><strong>#{massnahmeIndex + 1}:</strong> {massnahme.description}</p>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    <span>Verantwortlich: {massnahme.responsiblePerson}</span>
                                    <span className="mx-2">|</span>
                                    <span>Fällig bis: {massnahme.dueDate ? format(new Date(massnahme.dueDate), 'P', { locale }) : 'N/A'}</span>
                                </div>
                            </li>
                        ))}
                        </ul>
                    </div>
                )}

                {punkt.photoUrls && punkt.photoUrls.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-semibold">Fotos:</h4>
                    <div className="mt-2 grid grid-cols-2 gap-4">
                      {punkt.photoUrls.map((url, photoIndex) => (
                        <div key={photoIndex} className="no-break-inside">
                          <Image src={url} alt={`Foto für Punkt ${index + 1}`} width={300} height={200} className="rounded-md object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {(!begehung.punkte || begehung.punkte.length === 0) && (
                 <div className="text-center py-12 text-muted-foreground">
                    Für diese Begehung wurden keine Prüfpunkte erfasst.
                </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
