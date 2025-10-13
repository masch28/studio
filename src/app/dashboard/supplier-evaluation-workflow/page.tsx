
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useI18n } from '@/hooks/use-i18n';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { FileText, Award, Star, TrendingUp, ShieldCheck, HardHat, FilePlus, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ArrowDown } from 'lucide-react';

const WorkflowStep = ({ icon, title, children }: { icon: React.ReactNode, title: string, children: React.ReactNode }) => (
    <Card>
        <CardHeader className="flex flex-row items-start gap-4 space-y-0">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {icon}
            </div>
            <div>
                <CardTitle>{title}</CardTitle>
            </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
            {children}
        </CardContent>
    </Card>
);

const DownArrow = () => (
    <div className="flex justify-center items-center my-4">
        <ArrowDown className="h-8 w-8 text-muted-foreground" />
    </div>
)

export default function SupplierEvaluationWorkflowPage() {
    const { i18n } = useI18n();

    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6 print:hidden">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">Workflow: Lieferantenbewertung</h1>
                </div>
            </header>
            <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Prozess der Lieferantenbewertung</CardTitle>
                        <CardDescription>
                            Dieser Workflow beschreibt den standardisierten Prozess zur jährlichen Bewertung und Einstufung von Lieferanten.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <WorkflowStep icon={<FileText className="h-6 w-6" />} title="Schritt 1: Stammdaten pflegen">
                            <p>Stellen Sie sicher, dass die Stammdaten des Lieferanten vollständig sind, bevor Sie eine Bewertung vornehmen.</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li><strong>Zertifikatsrelevanz:</strong> Legen Sie fest, wie wichtig Zertifikate für diesen Lieferanten sind (Hoch, Mittel, Niedrig). Dies beeinflusst den Zertifikate-Score.</li>
                                <li><strong>Zertifikate:</strong> Pflegen Sie alle relevanten Zertifikate mit ihren Gültigkeitsdaten. Das System prüft diese automatisch auf Ablauf.</li>
                            </ul>
                        </WorkflowStep>

                        <DownArrow />

                        <WorkflowStep icon={<Pencil className="h-6 w-6" />} title="Schritt 2: Bewertung durchführen">
                            <p>Führen Sie die jährliche Bewertung für den relevanten Leistungszeitraum durch. Klicken Sie dazu auf der Detailseite eines Lieferanten auf "Bewertung hinzufügen".</p>
                            <ul className="list-disc pl-5 space-y-1 mt-2">
                                <li>Vergeben Sie Punkte (1-10) für die Kriterien: <strong>Qualität (35%), Lieferzuverlässigkeit (20%), Preis (15%)</strong> und <strong>Service (10%)</strong>.</li>
                                <li>Optionale Kriterien sind <strong>Nachhaltigkeit (5%)</strong> und <strong>Lebensmittelsicherheit (5%)</strong>. Werden diese nicht bewertet, wird ihre Gewichtung auf die anderen Kriterien verteilt.</li>
                            </ul>
                        </WorkflowStep>
                        
                        <DownArrow />

                        <WorkflowStep icon={<Star className="h-6 w-6" />} title="Schritt 3: Score-Berechnung & Einstufung">
                            <p>Die Gesamtpunktzahl wird aus zwei Teilen berechnet und bestimmt die Einstufung des Lieferanten.</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                                <div className="p-3 bg-background rounded-md border">
                                    <h4 className="font-semibold">Kriterien-Punkte (90%)</h4>
                                    <p>Die Summe der gewichteten Punkte aus den bewerteten Kriterien.</p>
                                </div>
                                <div className="p-3 bg-background rounded-md border">
                                    <h4 className="font-semibold">Zertifikate-Score (10%)</h4>
                                    <p>Automatisch berechnet basierend auf Relevanz und Gültigkeit der Zertifikate.</p>
                                </div>
                            </div>
                             <div className="mt-4 p-4 border-l-4 border-primary bg-primary/5 rounded-r-lg">
                                <h4 className="font-semibold flex items-center gap-2"><Award className="h-5 w-5" /> Lieferanten-Einstufung</h4>
                                <div className="flex items-center justify-around mt-2">
                                    <div><Badge variant="secondary" className="bg-green-100 border-green-200 text-green-800">A</Badge> &gt;= 8.00 Punkte</div>
                                    <div><Badge variant="default" className="bg-yellow-100 border-yellow-200 text-yellow-800">B</Badge> 5.00 - 7.99 Punkte</div>
                                    <div><Badge variant="destructive" className="bg-red-100 border-red-200 text-red-800">C</Badge> &lt; 5.00 Punkte</div>
                                </div>
                            </div>
                        </WorkflowStep>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

