
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowRight, FileText, Printer, PackageCheck, Package, Scissors, HardDrive, ScanLine, Palette, PackageSearch, Layers3, ArrowDown, ClipboardCheck, Award, Star, Pencil } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

const ProductionWorkflowStep = ({ icon, title, description, testPlans = [] }: { icon: React.ReactNode, title: string, description?: string, testPlans?: string[] }) => (
    <div className="flex flex-col items-center text-center p-4 border rounded-lg h-full bg-card shadow-sm">
        <div className="flex-shrink-0 w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
            {icon}
        </div>
        <h3 className="text-md font-semibold mb-2">{title}</h3>
        {description && <p className="text-muted-foreground text-sm flex-grow">{description}</p>}
        {testPlans.length > 0 && (
            <div className="mt-4 w-full">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Zugehörige Prüfungen/TAs:</p>
                <div className="space-y-1 text-left">
                    {testPlans.map(plan => (
                        <div key={plan} className="text-xs bg-muted/80 p-1.5 rounded-md flex items-center gap-2">
                           <FileText className="h-3 w-3" /> <span>{plan}</span>
                        </div>
                    ))}
                </div>
            </div>
        )}
    </div>
);


const SoftwareWorkflowSection = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <div>
        <h3 className="text-xl font-semibold mb-4 border-b pb-2">{title}</h3>
        <div className="space-y-6">
            {children}
        </div>
    </div>
);


const SoftwareWorkflowStep = ({ number, title, description, children }: { number: string, title: string, description: string, children?: React.ReactNode }) => (
    <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-lg">
            {number}
        </div>
        <div>
            <h4 className="font-semibold text-lg">{title}</h4>
            <p className="text-muted-foreground">{description}</p>
            {children && <div className="mt-4 pl-6 border-l-2 border-primary/20 space-y-4">{children}</div>}
        </div>
    </div>
);


const Arrow = () => (
    <div className="flex justify-center items-center my-4 md:my-0">
        <ArrowRight className="h-8 w-8 text-muted-foreground" />
    </div>
);

const DownArrow = () => (
    <div className="flex justify-center items-center my-4">
        <ArrowDown className="h-8 w-8 text-muted-foreground" />
    </div>
)


export default function WorkflowPage() {
    const { i18n } = useI18n();

    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6 print:hidden">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">Workflows</h1>
                </div>
                 <Button variant="outline" asChild>
                    <Link href="/dashboard/workflow/print" target="_blank">
                        <Printer className="mr-2 h-4 w-4" />
                        {i18n.print}
                    </Link>
                </Button>
            </header>
            <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
                 <Tabs defaultValue="gauge-lifecycle" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="gauge-lifecycle">Prüfmittel-Lebenszyklus</TabsTrigger>
                        <TabsTrigger value="supplier-evaluation">Lieferantenbewertung</TabsTrigger>
                        <TabsTrigger value="process">Produktionsprozess</TabsTrigger>
                    </TabsList>
                    <TabsContent value="gauge-lifecycle" className="mt-6">
                        <Card>
                             <CardHeader>
                                <CardTitle>{i18n.gaugeLifecycle}</CardTitle>
                                <CardDescription>{i18n.workflowDescription}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                <SoftwareWorkflowSection title={i18n.step1Title}>
                                    <SoftwareWorkflowStep 
                                        number="1.1"
                                        title={i18n.step1_1_title}
                                        description={i18n.step1_1_desc}
                                    />
                                    <SoftwareWorkflowStep 
                                        number="1.2"
                                        title={i18n.step1_2_title}
                                        description={i18n.step1_2_desc}
                                    />
                                </SoftwareWorkflowSection>

                                <SoftwareWorkflowSection title={i18n.step2Title}>
                                    <SoftwareWorkflowStep 
                                        number="2.1"
                                        title={i18n.step2_1_title}
                                        description={i18n.step2_1_desc}
                                    />
                                    <SoftwareWorkflowStep 
                                        number="2.2"
                                        title={i18n.step2_2_title}
                                        description={i18n.step2_2_desc}
                                    />
                                     <SoftwareWorkflowStep 
                                        number="2.3"
                                        title={i18n.step2_3_title}
                                        description={i18n.step2_3_desc}
                                    />
                                </SoftwareWorkflowSection>

                                <SoftwareWorkflowSection title={i18n.step3Title}>
                                     <SoftwareWorkflowStep 
                                        number="3.1"
                                        title={i18n.step3_1_title}
                                        description="Ein Prüfmittel zur externen Kalibrierung oder Reparatur senden."
                                    >
                                        <SoftwareWorkflowStep 
                                            number="1"
                                            title={i18n.step3_1_1_title}
                                            description={i18n.step3_1_1_desc}
                                        />
                                        <SoftwareWorkflowStep 
                                            number="2"
                                            title={i18n.step3_1_2_title}
                                            description={i18n.step3_1_2_desc}
                                        />
                                         <SoftwareWorkflowStep 
                                            number="3"
                                            title={i18n.step3_1_3_title}
                                            description={i18n.step3_1_3_desc}
                                        />
                                    </SoftwareWorkflowStep>
                                     <SoftwareWorkflowStep 
                                        number="3.2"
                                        title={i18n.step3_2_title}
                                        description="Ein Prüfmittel vorübergehend außer Betrieb nehmen."
                                    >
                                         <SoftwareWorkflowStep 
                                            number="1"
                                            title={i18n.step3_2_1_title}
                                            description={i18n.step3_2_1_desc}
                                        />
                                    </SoftwareWorkflowStep>
                                </SoftwareWorkflowSection>
                                
                                <SoftwareWorkflowSection title={i18n.step4_title}>
                                     <SoftwareWorkflowStep 
                                        number="4.1"
                                        title={i18n.step4_1_title}
                                        description={i18n.step4_1_desc}
                                    />
                                    <SoftwareWorkflowStep 
                                        number="4.2"
                                        title={i18n.step4_2_title}
                                        description={i18n.step4_2_desc}
                                    />
                                    <SoftwareWorkflowStep 
                                        number="4.3"
                                        title={i18n.step4_3_title}
                                        description={i18n.step4_3_desc}
                                    />
                                </SoftwareWorkflowSection>

                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="supplier-evaluation" className="mt-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Prozess der Lieferantenbewertung</CardTitle>
                                <CardDescription>
                                    Dieser Workflow beschreibt den standardisierten Prozess zur jährlichen Bewertung und Einstufung von Lieferanten.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                <SoftwareWorkflowSection title="Schritt 1: Stammdaten pflegen">
                                    <SoftwareWorkflowStep number="1" title="Stammdaten pflegen" description="Stellen Sie sicher, dass die Stammdaten des Lieferanten vollständig sind, bevor Sie eine Bewertung vornehmen.">
                                        <p className="text-sm text-muted-foreground mt-4">Dies beinhaltet:</p>
                                        <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-muted-foreground">
                                            <li><strong>Zertifikatsrelevanz:</strong> Legen Sie fest, wie wichtig Zertifikate für diesen Lieferanten sind (Hoch, Mittel, Niedrig). Dies beeinflusst den Zertifikate-Score.</li>
                                            <li><strong>Zertifikate:</strong> Pflegen Sie alle relevanten Zertifikate mit ihren Gültigkeitsdaten. Das System prüft diese automatisch auf Ablauf.</li>
                                        </ul>
                                    </SoftwareWorkflowStep>
                                </SoftwareWorkflowSection>

                                <SoftwareWorkflowSection title="Schritt 2: Bewertung durchführen">
                                    <SoftwareWorkflowStep number="2" title="Bewertung durchführen" description="Führen Sie die jährliche Bewertung für den relevanten Leistungszeitraum durch. Klicken Sie dazu auf der Detailseite eines Lieferanten auf 'Bewertung hinzufügen'.">
                                        <p className="text-sm text-muted-foreground mt-4">Vergeben Sie Punkte (1-10) für die Kriterien:</p>
                                        <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-muted-foreground">
                                            <li>Qualität (35%)</li>
                                            <li>Lieferzuverlässigkeit (20%)</li>
                                            <li>Preis (15%)</li>
                                            <li>Service (10%)</li>
                                            <li>Nachhaltigkeit (5%, optional)</li>
                                            <li>Lebensmittelsicherheit (5%, optional)</li>
                                        </ul>
                                        <p className="text-sm text-muted-foreground mt-2">Werden optionale Kriterien nicht bewertet, wird ihre Gewichtung auf die anderen Kriterien verteilt.</p>
                                    </SoftwareWorkflowStep>
                                </SoftwareWorkflowSection>

                                <SoftwareWorkflowSection title="Schritt 3: Score-Berechnung & Einstufung">
                                     <SoftwareWorkflowStep number="3" title="Score-Berechnung & Einstufung" description="Die Gesamtpunktzahl wird aus zwei Teilen berechnet und bestimmt die Einstufung des Lieferanten.">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                            <div className="p-3 bg-background rounded-md border">
                                                <h4 className="font-semibold">Kriterien-Punkte (90%)</h4>
                                                <p className="text-sm text-muted-foreground">Die Summe der gewichteten Punkte aus den bewerteten Kriterien.</p>
                                            </div>
                                            <div className="p-3 bg-background rounded-md border">
                                                <h4 className="font-semibold">Zertifikate-Score (10%)</h4>
                                                <p className="text-sm text-muted-foreground">Automatisch berechnet basierend auf Relevanz und Gültigkeit der Zertifikate.</p>
                                            </div>
                                        </div>
                                        <div className="mt-4 p-4 border-l-4 border-primary bg-primary/5 rounded-r-lg">
                                            <h4 className="font-semibold flex items-center gap-2"><Award className="h-5 w-5" /> Lieferanten-Einstufung</h4>
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-around mt-2 space-y-1 sm:space-y-0">
                                                <div><Badge variant="secondary" className="bg-green-100 border-green-200 text-green-800">A</Badge> &gt;= 8.00 Punkte</div>
                                                <div><Badge variant="default" className="bg-yellow-100 border-yellow-200 text-yellow-800">B</Badge> 5.00 - 7.99 Punkte</div>
                                                <div><Badge variant="destructive" className="bg-red-100 border-red-200 text-red-800">C</Badge> &lt; 5.00 Punkte</div>
                                            </div>
                                        </div>
                                    </SoftwareWorkflowStep>
                                </SoftwareWorkflowSection>
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="process" className="mt-6">
                        <Card className="print:border-none print:shadow-none">
                            <CardHeader>
                                <CardTitle>Produktionsprozess bei Ellerhold Oldenburg GmbH</CardTitle>
                                <CardDescription>Eine Visualisierung der Hauptproduktionsschritte und der dazugehörigen Qualitätsprüfungen.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                <div className="p-4 bg-muted/50 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-4 text-center">Wareneingang</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-5 items-stretch gap-4">
                                        <ProductionWorkflowStep 
                                            icon={<PackageSearch className="h-8 w-8" />}
                                            title="Wareneingangsprüfung"
                                            testPlans={['TA 128', 'Hygienestempel']}
                                        />
                                        <Arrow />
                                        <ProductionWorkflowStep 
                                            icon={<HardDrive className="h-8 w-8" />}
                                            title="Einlagerung"
                                            description='Rohstoffe werden eingelagert.'
                                        />
                                         <Arrow />
                                        <ProductionWorkflowStep 
                                            icon={<ClipboardCheck className="h-8 w-8" />}
                                            title="QS-Prüfung: Rohstoffe & Zertifikate"
                                            description='(parallel zur Einlagerung)'
                                            testPlans={['Abgleich Tech. Datenblatt', 'QS-Stichprobe']}
                                        />
                                    </div>
                                </div>

                                <DownArrow />

                                <div className="p-4 bg-muted/50 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-4 text-center">Druckvorstufe</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 items-stretch gap-4">
                                        <ProductionWorkflowStep 
                                            icon={<Layers3 className="h-8 w-8" />}
                                            title="Druckplatten- erstellung"
                                            testPlans={['FB DV 55', 'Lithoauftrag', 'Formproof', 'Visuelle Prüfung']}
                                        />
                                    </div>
                                </div>
                                
                                <DownArrow />

                                 <div className="p-4 bg-muted/50 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-4 text-center">Druck</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 items-stretch gap-4">
                                        <ProductionWorkflowStep 
                                            icon={<Printer className="h-8 w-8" />}
                                            title="Bogen-Offset / UV-Offset"
                                            description='Halbfertig-Bogenware und Rollenware werden produziert.'
                                            testPlans={['EAN-Prüfung', 'DPG-Prüfung', 'Prüfung Reibwerte', 'Prüfung Maßhaltigkeit', 'Satz- und Stand Prüfung', 'PDF-Abgleich', 'Prüfung Farbe', 'Prüfung Farbhaftung']}
                                        />
                                    </div>
                                </div>

                                <DownArrow />

                                <div className="p-4 bg-muted/50 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-4 text-center">Weiterverarbeitung & QS</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-5 items-stretch gap-4">
                                        <ProductionWorkflowStep 
                                            icon={<Scissors className="h-8 w-8" />}
                                            title="Rütteln, Schneiden, Stanzen"
                                            testPlans={['TA 177 Rütteln', 'TA 179 Zwischen-/Endprüfung']}
                                        />
                                        <Arrow />
                                        <ProductionWorkflowStep 
                                            icon={<Package className="h-8 w-8" />}
                                            title="Konfektionieren & Verpacken"
                                            testPlans={['TA 176 Kennzeichnung', 'TA 190 Sammelformen', 'TA 186 Verpackungsanweisung']}
                                        />
                                        <Arrow />
                                        <ProductionWorkflowStep 
                                            icon={<ClipboardCheck className="h-8 w-8" />}
                                            title="QS-Prüfung: Fertigware"
                                            description='Stichprobenartige Prüfung der fertigen Ware vor dem Versand.'
                                            testPlans={['DPG-Prüfung (Fertigware)']}
                                        />
                                    </div>
                                </div>

                                 <DownArrow />

                                <div className="p-4 bg-muted/50 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-4 text-center">Versand</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 items-stretch gap-4">
                                         <ProductionWorkflowStep 
                                            icon={<Palette className="h-8 w-8" />}
                                            title="Paletten verpacken"
                                            testPlans={['Mengenprüfung']}
                                        />
                                         <Arrow />
                                        <ProductionWorkflowStep 
                                            icon={<PackageCheck className="h-8 w-8" />}
                                            title="Warenausgang"
                                            testPlans={['Prüfung Materialidentität', 'Ausgangsprüfung TA 128']}
                                        />
                                    </div>
                                </div>

                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
