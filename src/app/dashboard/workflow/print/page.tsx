
'use client';

import { ArrowRight, FileText, Printer, PackageCheck, Package, Scissors, HardDrive, ScanLine, Palette, PackageSearch, Layers3, ArrowDown, ClipboardCheck } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

const WorkflowStep = ({ icon, title, description, testPlans = [] }: { icon: React.ReactNode, title: string, description?: string, testPlans?: string[] }) => (
    <div className="flex flex-col text-center p-2 border border-black rounded-lg h-full">
        <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mb-2 mx-auto">
            {icon}
        </div>
        <h3 className="text-sm font-semibold mb-1">{title}</h3>
        {description && <p className="text-xs text-gray-600 flex-grow">{description}</p>}
        {testPlans.length > 0 && (
            <div className="mt-2 w-full text-left">
                <p className="text-[10px] font-semibold text-gray-500 mb-1">Zugehörige Prüfungen/TAs:</p>
                <div className="space-y-1">
                    {testPlans.map(plan => (
                        <div key={plan} className="text-[9px] bg-gray-100 p-1 rounded-md flex items-center gap-1">
                           <FileText className="h-2.5 w-2.5" /> <span>{plan}</span>
                        </div>
                    ))}
                </div>
            </div>
        )}
    </div>
);


const Arrow = () => (
    <div className="flex justify-center items-center my-2">
        <ArrowRight className="h-6 w-6 text-gray-500" />
    </div>
);

const DownArrow = () => (
    <div className="flex justify-center items-center my-2">
        <ArrowDown className="h-6 w-6 text-gray-500" />
    </div>
)


export default function FactoryWorkflowPrintPage() {
    const { i18n, language } = useI18n();
    const locale = language === 'de' ? de : enUS;

    const handlePrint = () => {
        window.print();
    }

    return (
        <div className="p-4 md:p-8 print:p-0">
             <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
                <h1 className="text-2xl font-bold tracking-tight">Print Preview: Workflow</h1>
                <Button onClick={handlePrint}>
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.print}
                </Button>
            </header>
            <div className="prose-sm dark:prose-invert max-w-none">
                <div className="mb-4">
                    <h1 className="text-xl font-bold print-h1">Produktionsprozess Ellerhold Oldenburg GmbH</h1>
                    <p className="text-xs text-gray-500">Stand: {format(new Date(), 'dd. MMMM yyyy', { locale })}.</p>
                </div>
                
                 <div className="space-y-4">
                    <div className="p-2 border border-black rounded-lg">
                        <h3 className="font-semibold text-base mb-2 text-center">Wareneingang</h3>
                        <div className="grid grid-cols-5 items-stretch gap-2">
                             <WorkflowStep 
                                icon={<PackageSearch className="h-6 w-6" />}
                                title="Wareneingangsprüfung"
                                testPlans={['TA 128', 'Hygienestempel']}
                            />
                            <ArrowRight className="h-6 w-6 text-gray-500 m-auto" />
                            <WorkflowStep 
                                icon={<HardDrive className="h-6 w-6" />}
                                title="Einlagerung"
                            />
                            <ArrowRight className="h-6 w-6 text-gray-500 m-auto" />
                            <WorkflowStep 
                                icon={<ClipboardCheck className="h-6 w-6" />}
                                title="QS-Prüfung"
                                description="(parallel)"
                                testPlans={['Abgleich Tech. Datenblatt', 'QS-Stichprobe']}
                            />
                        </div>
                    </div>

                    <DownArrow />

                    <div className="p-2 border border-black rounded-lg">
                        <h3 className="font-semibold text-base mb-2 text-center">Druckvorstufe</h3>
                        <div className="grid grid-cols-2 items-stretch gap-2">
                            <WorkflowStep 
                                icon={<Layers3 className="h-6 w-6" />}
                                title="Druckplatten- erstellung"
                                testPlans={['FB DV 55', 'Lithoauftrag', 'Formproof', 'Visuelle Prüfung']}
                            />
                        </div>
                    </div>
                    
                    <DownArrow />

                     <div className="p-2 border border-black rounded-lg">
                        <h3 className="font-semibold text-base mb-2 text-center">Druck</h3>
                        <div className="grid grid-cols-2 items-stretch gap-2">
                            <WorkflowStep 
                                icon={<Printer className="h-6 w-6" />}
                                title="Bogen-Offset / UV-Offset"
                                description='Halbfertig-Bogenware und Rollenware werden produziert.'
                                testPlans={['EAN-Prüfung', 'DPG-Prüfung', 'Prüfung Reibwerte', 'Prüfung Maßhaltigkeit', 'Satz- und Stand Prüfung', 'PDF-Abgleich', 'Prüfung Farbe', 'Prüfung Farbhaftung']}
                            />
                        </div>
                    </div>

                    <DownArrow />

                    <div className="p-2 border border-black rounded-lg">
                        <h3 className="font-semibold text-base mb-2 text-center">Weiterverarbeitung & QS</h3>
                        <div className="grid grid-cols-5 items-stretch gap-2">
                            <WorkflowStep 
                                icon={<Scissors className="h-6 w-6" />}
                                title="Rütteln, Schneiden, Stanzen"
                                testPlans={['TA 177 Rütteln', 'TA 179 Zwischen-/Endprüfung']}
                            />
                             <ArrowRight className="h-6 w-6 text-gray-500 m-auto" />
                            <WorkflowStep 
                                icon={<Package className="h-6 w-6" />}
                                title="Konfektionieren & Verpacken"
                                testPlans={['TA 176 Kennzeichnung', 'TA 190 Sammelformen', 'TA 186 Verpackungsanweisung']}
                            />
                             <ArrowRight className="h-6 w-6 text-gray-500 m-auto" />
                             <WorkflowStep 
                                icon={<ClipboardCheck className="h-6 w-6" />}
                                title="QS-Prüfung: Fertigware"
                                testPlans={['DPG-Prüfung (Fertigware)']}
                            />
                        </div>
                    </div>

                     <DownArrow />

                    <div className="p-2 border border-black rounded-lg">
                        <h3 className="font-semibold text-base mb-2 text-center">Versand</h3>
                        <div className="grid grid-cols-3 items-stretch gap-2">
                             <WorkflowStep 
                                icon={<Palette className="h-6 w-6" />}
                                title="Paletten verpacken"
                                testPlans={['Mengenprüfung']}
                            />
                             <ArrowRight className="h-6 w-6 text-gray-500 m-auto" />
                            <WorkflowStep 
                                icon={<PackageCheck className="h-6 w-6" />}
                                title="Warenausgang"
                                testPlans={['Prüfung Materialidentität', 'Ausgangsprüfung TA 128']}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
