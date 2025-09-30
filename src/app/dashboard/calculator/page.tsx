
'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useI18n } from '@/hooks/use-i18n';
import { Calculator as CalculatorIcon, Hash, RotateCcw, Info, Printer } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getAllMaterials, getAllLabelFormats } from '@/lib/actions';
import type { Material, LabelFormat } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';

const calculatorSchema = z.object({
    outerDiameter: z.string().min(1, 'Außendurchmesser ist ein Pflichtfeld.'),
    coreDiameter: z.string().min(1, 'Kerndurchmesser ist ein Pflichtfeld.'),
    materialThickness: z.string().min(1, 'Materialstärke ist ein Pflichtfeld.'),
    labelRepeat: z.string().min(1, 'Etikettenrapport ist ein Pflichtfeld.'),
});

type CalculatorFormValues = z.infer<typeof calculatorSchema>;

function MeasurementGraphic() {
  return (
    <div className="w-24 h-24 flex-shrink-0">
       <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="45" fill="hsl(var(--muted))" stroke="hsl(var(--border))" strokeWidth="2"/>
        <circle cx="50" cy="50" r="15" fill="white" stroke="hsl(48, 95%, 56%)" strokeWidth="3"/>
        <line x1="5" y1="50" x2="95" y2="50" stroke="hsl(var(--destructive))" strokeWidth="1.5" />
        <path d="M 5 50 L 15 45 M 5 50 L 15 55" stroke="hsl(var(--destructive))" strokeWidth="1.5" fill="none" />
        <path d="M 95 50 L 85 45 M 95 50 L 85 55" stroke="hsl(var(--destructive))" strokeWidth="1.5" fill="none" />
      </svg>
    </div>
  );
}


export default function CalculatorPage() {
  const { i18n, language } = useI18n();
  const [result, setResult] = useState<number | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [labelFormats, setLabelFormats] = useState<LabelFormat[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('manual');
  const [selectedLabelFormatId, setSelectedLabelFormatId] = useState<string>('manual');
  const [exampleData, setExampleData] = useState<{ diameter: number; labels: number }[] | null>(null);

  const form = useForm<CalculatorFormValues>({
    resolver: zodResolver(calculatorSchema),
    defaultValues: {
      outerDiameter: '',
      coreDiameter: language === 'de' ? '172,4' : '172.4',
      materialThickness: '',
      labelRepeat: '',
    },
  });

  useEffect(() => {
    async function fetchData() {
      const [materialData, formatData] = await Promise.all([
        getAllMaterials(),
        getAllLabelFormats(),
      ]);
      setMaterials(materialData);
      setLabelFormats(formatData);
    }
    fetchData();
  }, []);

  const handleMaterialChange = (materialId: string) => {
    setSelectedMaterialId(materialId);
    if (materialId === 'manual') {
      form.setValue('materialThickness', '');
    } else {
      const selectedMat = materials.find(m => m.id === materialId);
      if (selectedMat) {
        form.setValue('materialThickness', String(selectedMat.thickness).replace('.', ','));
      }
    }
    setResult(null);
    setExampleData(null);
  }
  
  const handleLabelFormatChange = (formatId: string) => {
    setSelectedLabelFormatId(formatId);
    if (formatId === 'manual') {
      form.setValue('labelRepeat', '');
    } else {
      const selectedFormat = labelFormats.find(f => f.id === formatId);
      if (selectedFormat) {
        form.setValue('labelRepeat', String(selectedFormat.length).replace('.', ','));
      }
    }
    setResult(null);
    setExampleData(null);
  }

  const calculateLabels = (values: CalculatorFormValues) => {
    const od = parseFloat(values.outerDiameter.replace(',', '.'));
    const cd = parseFloat(values.coreDiameter.replace(',', '.'));
    const mt = parseFloat(values.materialThickness.replace(',', '.'));
    const lr = parseFloat(values.labelRepeat.replace(',', '.'));

    if (isNaN(od) || isNaN(cd) || isNaN(mt) || isNaN(lr) || mt === 0 || lr === 0) {
      setResult(null);
      setExampleData(null);
      return;
    }

    const calculateLabelsForDiameter = (diameter: number) => {
      const od_m = diameter / 1000;
      const cd_m = cd / 1000;
      const mt_m = mt / 1000;
      const lr_m = lr / 1000;

      const materialLength = (Math.PI * (Math.pow(od_m, 2) - Math.pow(cd_m, 2))) / (4 * mt_m);
      if (materialLength <= 0) {
        return 0;
      }
      return Math.floor(materialLength / lr_m);
    };
    
    setResult(calculateLabelsForDiameter(od));

    // Generate example table data
    const examples = [];
    for (let diameter = 172; diameter <= 600; diameter += 10) {
      examples.push({
        diameter,
        labels: calculateLabelsForDiameter(diameter)
      });
    }
    setExampleData(examples);
  };
  
  const handleReset = () => {
    form.reset({
      outerDiameter: '',
      coreDiameter: language === 'de' ? '172,4' : '172.4',
      materialThickness: '',
      labelRepeat: '',
    });
    setResult(null);
    setExampleData(null);
    setSelectedMaterialId('manual');
    setSelectedLabelFormatId('manual');
  };

  const handlePrint = () => {
    window.print();
  };


  return (
    <>
    <style jsx global>{`
        @media print {
            @page {
                size: A4 portrait;
                margin: 1.5cm;
            }
            body {
                background: white !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
            .print-hidden {
                display: none !important;
            }
            main {
                padding: 0 !important;
            }
            .print-container {
                box-shadow: none !important;
                border: none !important;
                padding: 1rem !important;
                margin: 0 !important;
                max-width: none !important;
            }
            .no-print {
                display: none !important;
            }
            .prose {
                --tw-prose-body: black;
                --tw-prose-headings: black;
                --tw-prose-lead: black;
                --tw-prose-links: black;
                --tw-prose-bold: black;
                --tw-prose-counters: black;
                --tw-prose-bullets: black;
                --tw-prose-hr: #e5e7eb;
                --tw-prose-quotes: black;
                --tw-prose-quote-borders: #e5e7eb;
                --tw-prose-captions: #6b7280;
                --tw-prose-code: black;
                --tw-prose-pre-code: #e5e7eb;
                --tw-prose-pre-bg: #f3f4f6;
                --tw-prose-th-borders: #d1d5db;
                --tw-prose-td-borders: #e5e7eb;
            }
        }
    `}</style>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6 print-hidden">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <h1 className="text-xl font-semibold">{i18n.calculator}</h1>
        </div>
      </header>
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        <Card className="max-w-2xl mx-auto print-container prose dark:prose-invert">
          <CardHeader>
            <CardTitle>{i18n.labelRollCalculator}</CardTitle>
            <CardDescription className="no-print">{i18n.labelRollCalculatorDescription}</CardDescription>
          </CardHeader>
          <CardContent>
             <Alert variant="default" className="mb-6">
                 <div className="flex items-start gap-4">
                    <MeasurementGraphic />
                    <AlertDescription>
                        {i18n.calculatorHint}
                    </AlertDescription>
                 </div>
            </Alert>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(calculateLabels)} className="space-y-6 no-print">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="outerDiameter"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.outerDiameter} (mm) *</FormLabel>
                      <FormControl>
                        <Input placeholder="z.B. 250" {...field} onChange={(e) => {field.onChange(e); setResult(null); setExampleData(null);}} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="coreDiameter"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.coreDiameter} (mm) *</FormLabel>
                      <FormControl>
                        <Input placeholder={language === 'de' ? 'z.B. 172,4' : 'e.g. 172.4'} {...field} onChange={(e) => {field.onChange(e); setResult(null); setExampleData(null);}} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Material *</Label>
                  <Select onValueChange={handleMaterialChange} value={selectedMaterialId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Material auswählen" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manuelle Eingabe</SelectItem>
                      {materials.map((mat) => (
                        <SelectItem key={mat.id} value={mat.id}>{mat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                 <FormField
                  control={form.control}
                  name="materialThickness"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.materialThickness} (mm) *</FormLabel>
                       <FormControl>
                          <Input 
                            placeholder={language === 'de' ? 'z.B. 0,15' : 'e.g. 0.15'}
                            step="0.001" 
                            readOnly={selectedMaterialId !== 'manual'}
                            className={selectedMaterialId !== 'manual' ? 'bg-muted' : ''}
                            {...field}
                             onChange={(e) => {field.onChange(e); setResult(null); setExampleData(null);}}
                          />
                       </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                      <Label>Etikettenformat *</Label>
                      <Select onValueChange={handleLabelFormatChange} value={selectedLabelFormatId}>
                      <SelectTrigger>
                          <SelectValue placeholder="Format auswählen" />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="manual">Manuelle Eingabe</SelectItem>
                          {labelFormats.map((format) => (
                          <SelectItem key={format.id} value={format.id}>{format.name}</SelectItem>
                          ))}
                      </SelectContent>
                      </Select>
                  </div>
                 <FormField
                  control={form.control}
                  name="labelRepeat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.labelRepeat} (mm) *</FormLabel>
                      <FormControl>
                          <Input 
                              placeholder={language === 'de' ? 'z.B. 101,6' : 'e.g. 101.6'}
                              readOnly={selectedLabelFormatId !== 'manual'}
                              className={selectedLabelFormatId !== 'manual' ? 'bg-muted' : ''}
                              {...field}
                               onChange={(e) => {field.onChange(e); setResult(null); setExampleData(null);}}
                          />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex gap-2 pt-2">
                  <Button type="submit" className="w-full">
                  <CalculatorIcon className="mr-2 h-4 w-4" />
                  {i18n.calculate}
                  </Button>
                  <Button onClick={handleReset} variant="outline" className="w-full" type="button">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Zurücksetzen
                  </Button>
              </div>
            </form>
            </Form>
          </CardContent>
           {(result !== null || exampleData) && (
             <CardFooter className="flex-col items-start gap-4 pt-4 border-t">
                {result !== null && (
                    <Alert className="bg-primary/5 border-primary/20">
                        <Hash className="h-4 w-4" />
                        <AlertTitle className="text-primary font-bold">{i18n.calculatedNumberOfLabels}</AlertTitle>
                        <AlertDescription className="text-xl font-semibold text-foreground">
                            {result.toLocaleString(language === 'de' ? 'de-DE' : 'en-US')} {i18n.labels}
                        </AlertDescription>
                    </Alert>
                )}
                {exampleData && (
                    <div className="space-y-2 pt-4 w-full">
                        <h4 className="font-medium">Beispieltabelle</h4>
                        <p className="text-sm text-muted-foreground no-print">
                            Basierend auf Ihren Angaben zu Kerndurchmesser, Materialstärke und Etikettenrapport.
                        </p>
                        <ScrollArea className="h-72 rounded-md border">
                            <Table>
                                <TableHeader className="sticky top-0 bg-muted">
                                <TableRow>
                                    <TableHead className="w-[150px]">Außendurchmesser</TableHead>
                                    <TableHead className="text-right">Etikettenanzahl</TableHead>
                                </TableRow>
                                </TableHeader>
                                <TableBody>
                                {exampleData.map((item) => (
                                    <TableRow key={item.diameter}>
                                    <TableCell>{item.diameter.toFixed(2)} mm</TableCell>
                                    <TableCell className="text-right font-mono">{item.labels.toLocaleString(language === 'de' ? 'de-DE' : 'en-US')}</TableCell>
                                    </TableRow>
                                ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </div>
                )}
                {result !== null && (
                    <Button onClick={handlePrint} variant="secondary" className="w-full mt-4 print-hidden">
                        <Printer className="mr-2 h-4 w-4" />
                        Report drucken
                    </Button>
                )}
             </CardFooter>
           )}
        </Card>
      </main>
    </div>
    </>
  );
}
