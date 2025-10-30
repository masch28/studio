

'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Loader2, Calendar, User, ClipboardCheck, AlertTriangle, CheckCircle, Camera, PlusCircle, Users, Pencil, Printer, Repeat } from 'lucide-react';
import type { Begehung, Punkt, Massnahme } from '@/lib/types';
import { createFollowUpBegehungAction, getBegehungById } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import Image from 'next/image';
import { Textarea } from '@/components/ui/textarea';
import { MassnahmeForm } from '@/components/massnahme-form';
import { useToast } from '@/hooks/use-toast';

export default function BegehungDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [begehung, setBegehung] = useState<Begehung | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCreatingFollowUp, setIsCreatingFollowUp] = useState(false);
  const { toast } = useToast();
  const { hasPermission } = usePermissions();
  const { i18n, language } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  const locale = language === 'de' ? de : enUS;

  const [isMassnahmeFormOpen, setIsMassnahmeFormOpen] = useState(false);
  const [selectedPunkt, setSelectedPunkt] = useState<Punkt | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getBegehungById(params.id);
      if (!data) {
        notFound();
      }
      setBegehung(data);
      setLoading(false);
    }
    fetchData();
  }, [params.id, refreshKey]);
  
  const handleAddMassnahme = (punkt: Punkt) => {
    setSelectedPunkt(punkt);
    setIsMassnahmeFormOpen(true);
  };
  
  const handleCreateFollowUp = async () => {
    if (!begehung) return;
    setIsCreatingFollowUp(true);
    const result = await createFollowUpBegehungAction(begehung.id);
    if (result.success && result.newBegehungId) {
        toast({
            title: "Folgebegehung erstellt",
            description: "Die neue Begehung wurde als Entwurf angelegt.",
        });
        router.push(`/dashboard/begehungen/${result.newBegehungId}/edit`);
    } else {
        toast({
            variant: "destructive",
            title: "Fehler",
            description: result.message || "Die Folgebegehung konnte nicht erstellt werden.",
        });
    }
    setIsCreatingFollowUp(false);
  };

  if (loading || !begehung) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const hasNokPunkte = begehung.punkte?.some(p => p.status === 'Nicht OK');

  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard/begehungen">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Zurück</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{begehung.title}</h1>
            <p className="text-sm text-muted-foreground">
              Durchgeführt am {format(new Date(begehung.date), 'P', { locale })} von {begehung.inspectorName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
            {hasNokPunkte && (
                <Button variant="secondary" onClick={handleCreateFollowUp} disabled={isCreatingFollowUp}>
                    {isCreatingFollowUp ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Repeat className="mr-2 h-4 w-4" />}
                    Folgebegehung erstellen
                </Button>
            )}
            <Button variant="outline" asChild>
                <Link href={`/dashboard/begehungen/${begehung.id}/report`} target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    Bericht drucken
                </Link>
            </Button>
            <Button variant="outline" asChild>
                <Link href={`/dashboard/begehungen/${begehung.id}/edit`}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Bearbeiten
                </Link>
            </Button>
        </div>
      </header>
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        <Card>
            <CardHeader>
                <CardTitle>Details zur Begehung</CardTitle>
            </CardHeader>
            <CardContent>
                 <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">Teilnehmer</p>
                        <p className="font-medium">{begehung.participants?.join(', ') || 'Keine Angabe'}</p>
                    </div>
                </div>
            </CardContent>
        </Card>

        {(begehung.punkte || []).map((punkt, index) => (
          <Card key={punkt.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  {punkt.status === 'OK' ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                  )}
                  Punkt #{index + 1}: {punkt.status}
                </CardTitle>
                 {punkt.status === 'Nicht OK' && (
                  <Button size="sm" variant="outline" onClick={() => handleAddMassnahme(punkt)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Maßnahme
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">{punkt.description}</p>
              {punkt.status === 'Nicht OK' && punkt.bemerkung && (
                <div className="space-y-1">
                    <h4 className="font-medium text-sm text-destructive">Bemerkung:</h4>
                    <p className="text-sm p-3 bg-destructive/10 rounded-lg border border-destructive/20">{punkt.bemerkung}</p>
                </div>
              )}
               {punkt.massnahmen && punkt.massnahmen.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm mb-2">Maßnahmen</h4>
                  <div className="space-y-2">
                    {punkt.massnahmen.map((massnahme, massnahmeIndex) => (
                      <div key={massnahme.id || `massnahme-${massnahmeIndex}`} className="p-3 border rounded-md bg-muted/50">
                        <p className="font-semibold">Maßnahme #{massnahmeIndex + 1}: {massnahme.description}</p>
                        <p className="text-xs text-muted-foreground">Verantwortlich: {massnahme.responsiblePerson}</p>
                        <p className="text-xs text-muted-foreground">Fällig bis: {massnahme.dueDate ? format(new Date(massnahme.dueDate), 'P', { locale }) : 'N/A'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {punkt.photoUrls && punkt.photoUrls.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                    <Camera className="h-4 w-4" />
                    Fotos
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {punkt.photoUrls.map(url => (
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                        <div className="aspect-square relative w-full overflow-hidden rounded-md">
                           <Image src={url} alt={`Foto für Punkt ${index + 1}`} fill className="object-cover transition-transform hover:scale-105" />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {(!begehung.punkte || begehung.punkte.length === 0) && (
            <div className="text-center py-12 text-muted-foreground">
                Für diese Begehung wurden keine Prüfpunkte erfasst.
            </div>
        )}
      </main>
    </div>
     {selectedPunkt && (
        <MassnahmeForm
            punkt={selectedPunkt}
            begehung={begehung}
            open={isMassnahmeFormOpen}
            onOpenChange={setIsMassnahmeFormOpen}
            onSuccess={triggerRefresh}
        />
     )}
    </>
  );
}
