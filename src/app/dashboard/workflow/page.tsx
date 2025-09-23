
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowRight, CheckCircle, Clock, PlusCircle, Wrench, Ban, AlertTriangle, FileText, Download, Building, HardHat, Printer, SendToBack } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { SidebarTrigger } from '@/components/ui/sidebar';

const Step = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
    <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-12 h-12 bg-primary/10 text-primary rounded-lg flex items-center justify-center print:bg-transparent print:border print:border-primary">
            {icon}
        </div>
        <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
        </div>
    </div>
);

const Arrow = () => (
    <div className="flex justify-center items-center">
        <ArrowRight className="h-6 w-6 text-muted-foreground" />
    </div>
);


export default function WorkflowPage() {
    const { i18n } = useI18n();

    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6 print:hidden">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">{i18n.workflow}</h1>
                </div>
                <Button variant="outline" asChild>
                    <Link href="/dashboard/workflow/print" target="_blank">
                        <Printer className="mr-2 h-4 w-4" />
                        {i18n.print}
                    </Link>
                </Button>
            </header>
            <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
                <Card className="print:border-none print:shadow-none">
                    <CardHeader>
                        <CardTitle>{i18n.gaugeLifecycle}</CardTitle>
                        <CardDescription>{i18n.workflowDescription}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                       
                        {/* Section 1: Creation & Monitoring */}
                        <div className='p-6 border rounded-lg bg-card print:border-black print:p-0 print:bg-transparent'>
                            <h2 className="text-xl font-bold mb-6 text-center md:text-left">{i18n.step1Title}</h2>
                            <div className="grid grid-cols-1 md:grid-cols-[2fr_auto_2fr] md:items-center gap-6">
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
                        <div className='p-6 border rounded-lg bg-card print:border-black print:p-0 print:bg-transparent page-break-before'>
                             <h2 className="text-xl font-bold mb-6 text-center md:text-left">{i18n.step2Title}</h2>
                            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-start gap-x-4">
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
                        <div className='p-6 border rounded-lg bg-card print:border-black print:p-0 print:bg-transparent page-break-before'>
                             <h2 className="text-xl font-bold mb-6 text-center md:text-left">{i18n.step3Title}</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-6 p-4 border rounded-md print:border-black">
                                     <h3 className="font-semibold text-lg text-center">{i18n.step3_1_title}</h3>
                                     <Step 
                                        icon={<Wrench className="h-6 w-6" />}
                                        title={i18n.step3_1_1_title}
                                        description={i18n.step3_1_1_desc}
                                    />
                                     <div className="flex justify-center my-4 md:my-0 items-center">
                                        <ArrowRight className="h-6 w-6 text-muted-foreground rotate-90 md:rotate-0" />
                                     </div>
                                     <Step 
                                        icon={<Printer className="h-6 w-6" />}
                                        title={i18n.step3_1_2_title}
                                        description={i18n.step3_1_2_desc}
                                    />
                                     <div className="flex justify-center my-4 md:my-0 items-center">
                                        <ArrowRight className="h-6 w-6 text-muted-foreground rotate-90 md:rotate-0" />
                                     </div>
                                      <Step 
                                        icon={<SendToBack className="h-6 w-6" />}
                                        title={i18n.step3_1_3_title}
                                        description={i18n.step3_1_3_desc}
                                    />
                                </div>
                                <div className="space-y-6 p-4 border rounded-md print:border-black">
                                    <h3 className="font-semibold text-lg text-center">{i18n.step3_2_title}</h3>
                                    <Step 
                                        icon={<Ban className="h-6 w-6" />}
                                        title={i18n.step3_2_1_title}
                                        description={i18n.step3_2_1_desc}
                                    />
                                </div>
                            </div>
                        </div>

                         {/* Section 4: Contracts */}
                        <div className='p-6 border rounded-lg bg-card print:border-black print:p-0 print:bg-transparent page-break-before'>
                             <h2 className="text-xl font-bold mb-6 text-center md:text-left">{i18n.step4_title}</h2>
                            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-start gap-x-4">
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
                        <div className='p-6 border rounded-lg bg-card print:border-black print:p-0 print:bg-transparent page-break-before'>
                             <h2 className="text-xl font-bold mb-6 text-center">Das Ergebnis: Audit-sichere Dokumentation</h2>
                             <div className="text-center max-w-2xl mx-auto">
                                <p className="text-muted-foreground mb-6">
                                    Die konsequente Anwendung dieses Workflows stellt sicher, dass alle Prüfmittel korrekt verwaltet, kalibriert und dokumentiert sind. Das Ergebnis ist ein lückenloser Nachweis.
                                </p>
                             </div>
                        </div>

                    </CardContent>
                </Card>
            </main>
        </div>
    );

}
