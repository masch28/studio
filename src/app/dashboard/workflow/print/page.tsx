
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowRight, CheckCircle, Clock, PlusCircle, Wrench, Ban, AlertTriangle, FileText, Download, Building, HardHat, Printer } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import Link from 'next/link';

const Step = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
    <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-12 h-12 bg-primary/10 text-primary rounded-lg flex items-center justify-center print:bg-transparent print:border print:border-black">
            {icon}
        </div>
        <div>
            <h3 className="text-lg font-semibold print:text-base">{title}</h3>
            <p className="text-muted-foreground print:text-black">{description}</p>
        </div>
    </div>
);

const Arrow = () => (
    <div className="flex justify-center my-4 print:hidden">
        <ArrowRight className="h-6 w-6 text-muted-foreground" />
    </div>
);

export default function WorkflowPrintPage() {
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
            <div className="prose dark:prose-invert max-w-none">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold print-h1">{i18n.gaugeLifecycle}</h1>
                    <p className="text-muted-foreground">Report generated on {format(new Date(), 'PPP', { locale })}.</p>
                </div>
                
                <div className="space-y-8">
                    {/* Section 1: Creation & Monitoring */}
                    <div className='p-6 border-black border rounded-lg bg-card print:border print:p-4'>
                        <h2 className="text-xl font-bold mb-6 text-left print-h2">{i18n.step1Title}</h2>
                        <div className="space-y-6">
                            <Step 
                                icon={<PlusCircle className="h-6 w-6" />}
                                title={i18n.step1_1_title}
                                description={i18n.step1_1_desc}
                            />
                            <Arrow />
                            <Step 
                                icon={<CheckCircle className="h-6 w-6" />}
                                title={i18n.step1_2_title}
                                description={i18n.step1_2_desc}
                            />
                        </div>
                    </div>

                        {/* Section 2: Calibration Cycle */}
                    <div className='p-6 border-black border rounded-lg bg-card print:border print:p-4 page-break-before'>
                            <h2 className="text-xl font-bold mb-6 text-left print-h2">{i18n.step2Title}</h2>
                        <div className="space-y-6">
                            <Step 
                                icon={<Clock className="h-6 w-6" />}
                                title={i18n.step2_1_title}
                                description={i18n.step2_1_desc}
                            />
                            <Arrow />
                            <Step 
                                icon={<AlertTriangle className="h-6 w-6" />}
                                title={i18n.step2_2_title}
                                description={i18n.step2_2_desc}
                            />
                            <Arrow />
                            <Step 
                                icon={<FileText className="h-6 w-6" />}
                                title={i18n.step2_3_title}
                                description={i18n.step2_3_desc}
                            />
                        </div>
                    </div>

                    {/* Section 3: Exceptions */}
                    <div className='p-6 border-black border rounded-lg bg-card print:border print:p-4 page-break-before'>
                            <h2 className="text-xl font-bold mb-6 text-left print-h2">{i18n.step3Title}</h2>
                        <div className="grid grid-cols-1 gap-8">
                            <div className="space-y-6 p-4 border rounded-md border-black">
                                    <h3 className="font-semibold text-lg text-center print-h3">{i18n.step3_1_title}</h3>
                                    <Step 
                                    icon={<Wrench className="h-6 w-6" />}
                                    title={i18n.step3_1_1_title}
                                    description={i18n.step3_1_1_desc}
                                />
                                    <Arrow />
                                    <Step 
                                    icon={<Download className="h-6 w-6" />}
                                    title={i18n.step3_1_2_title}
                                    description={i18n.step3_1_2_desc}
                                />
                            </div>
                            <div className="space-y-6 p-4 border rounded-md border-black">
                                <h3 className="font-semibold text-lg text-center print-h3">{i18n.step3_2_title}</h3>
                                <Step 
                                    icon={<Ban className="h-6 w-6" />}
                                    title={i18n.step3_2_1_title}
                                    description={i18n.step3_2_1_desc}
                                />
                            </div>
                        </div>
                    </div>

                        {/* Section 4: Contracts */}
                    <div className='p-6 border-black border rounded-lg bg-card print:border print:p-4 page-break-before'>
                            <h2 className="text-xl font-bold mb-6 text-left print-h2">{i18n.step4_title}</h2>
                        <div className="space-y-6">
                            <Step 
                                icon={<Building className="h-6 w-6" />}
                                title={i18n.step4_1_title}
                                description={i18n.step4_1_desc}
                            />
                            <Arrow />
                            <Step 
                                icon={<FileText className="h-6 w-6" />}
                                title={i18n.step4_2_title}
                                description={i18n.step4_2_desc}
                            />
                            <Arrow />
                            <Step 
                                icon={<HardHat className="h-6 w-6" />}
                                title={i18n.step4_3_title}
                                description={i18n.step4_3_desc}
                            />
                        </div>
                    </div>
                     {/* Section 5: The Result */}
                        <div className='p-6 border-black border rounded-lg bg-card print:border print:p-4 page-break-before'>
                             <h2 className="text-xl font-bold mb-6 text-left print-h2">Das Ergebnis: Audit-sichere Dokumentation</h2>
                             <div className="text-center max-w-2xl mx-auto">
                                <p className="text-muted-foreground mb-6 print:text-black">
                                    Die konsequente Anwendung dieses Workflows stellt sicher, dass alle Prüfmittel korrekt verwaltet, kalibriert und dokumentiert sind. Das Ergebnis ist ein lückenloser Nachweis, der jederzeit in einem formatierten Audit-Bericht exportiert werden kann.
                                </p>
                             </div>
                        </div>
                </div>
            </div>
        </div>
    );
}
