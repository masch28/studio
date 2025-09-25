
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowRight, CheckCircle, Clock, PlusCircle, Wrench, Ban, AlertTriangle, FileText, Download, Building, HardHat, Printer, PackageCheck, Package, Printing, Scissors, PackageOutput } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

const WorkflowStep = ({ icon, title, description, testPlans = [] }: { icon: React.ReactNode, title: string, description: string, testPlans?: string[] }) => (
    <div className="flex flex-col text-center p-4 border border-black rounded-lg h-full">
        <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3 mx-auto">
            {icon}
        </div>
        <h3 className="text-base font-semibold mb-1">{title}</h3>
        <p className="text-xs text-gray-600 flex-grow">{description}</p>
        {testPlans.length > 0 && (
            <div className="mt-3 w-full text-left">
                <p className="text-xs font-semibold text-gray-500 mb-1">Zugehörige Prüfpläne:</p>
                <div className="space-y-1">
                    {testPlans.map(plan => (
                        <div key={plan} className="text-xs bg-gray-100 p-1 rounded-md flex items-center gap-1.5">
                           <FileText className="h-3 w-3" /> <span>{plan}</span>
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
                    <h1 className="text-xl font-bold print-h1">Produktionsworkflow & Qualitäts-Gates</h1>
                    <p className="text-xs text-gray-500">Stand: {format(new Date(), 'dd. MMMM yyyy', { locale })}.</p>
                </div>
                
                 <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-stretch gap-2">
                    <WorkflowStep 
                        icon={<PackageCheck className="h-6 w-6" />}
                        title="Wareneingang"
                        description="Annahme und Überprüfung von Rohmaterialien."
                        testPlans={['Prüfplan Wareneingang (Sichtprüfung)']}
                    />
                    <Arrow />
                        <WorkflowStep 
                        icon={<Printing className="h-6 w-6" />}
                        title="Druck"
                        description="Der Druckprozess der Etiketten und Verpackungen."
                        testPlans={['DPG Konformitätsprüfung']}
                    />
                    <Arrow />
                    <WorkflowStep 
                        icon={<Scissors className="h-6 w-6" />}
                        title="Konfektion"
                        description="Zuschneiden, Stanzen und finale Vorbereitung."
                        testPlans={['Dimensionsprüfung (Längenmaßstab)']}
                    />
                    <Arrow />
                    <WorkflowStep 
                        icon={<PackageOutput className="h-6 w-6" />}
                        title="Warenausgang"
                        description="Finale Qualitätskontrolle und Versand."
                        testPlans={['Endkontrolle (Sichtprüfung)']}
                    />
                </div>
            </div>
        </div>
    );
}

