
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

function ThreeTomatoesIcon() {
    return (
        <svg width="45" height="15" viewBox="0 0 180 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="inline-block ml-2">
            <g>
                <path d="M26.4 55.5c-9.5 0-17.9-3.5-23.7-9.3 -2.3-2.3-4.1-5-5.3-7.9 -2-4.8-2.6-10.1-1.8-15.3 1.2-7.6 5.3-14.2 11.2-18.9C11.6 0.3 17.4-1.8 23.6-1.8c9.5 0 17.9 3.5 23.7 9.3 2.3 2.3 4.1 5 5.3 7.9 2 4.8 2.6 10.1 1.8 15.3 -1.2 7.6-5.3 14.2-11.2 18.9C38.4 53.7 32.6 55.5 26.4 55.5z" fill="#D93732"/>
                <path d="M5.9 40c-0.6-2.5-0.9-5.1-0.9-7.7 0-3.3 0.6-6.6 1.8-9.7 1-2.6 2.5-5 4.3-7.1 2.3-2.5 5.1-4.6 8.3-5.9 3-1.2 6.3-1.8 9.6-1.8 3.3 0 6.6 0.6 9.7 1.8 2.6 1 5 2.5 7.1 4.3 2.5 2.3 4.6 5.1 5.9 8.3 1.2 3 1.8 6.3 1.8 9.6" fill="#fff"/>
                <path d="M26.3 8.2c-1.2 0-2.4-0.1-3.6-0.2 -1.1-0.1-2.2-0.2-3.3-0.4 -2.1-0.3-4.1-0.8-6-1.3l-2.2-0.6c-0.8-0.2-1.5-0.4-2.3-0.7 -0.8-0.3-1.5-0.6-2.2-1 -0.7-0.4-1.3-0.7-1.9-1.1 -0.6-0.4-1-0.8-1.5-1.2l-0.8-0.6C1.9 0.7 1.4 0.2 1 0v0c1.2 1 2.5 1.8 3.9 2.6 1.4 0.8 2.8 1.4 4.3 1.9 1.5 0.5 3 0.9 4.6 1.2 1.6 0.3 3.2 0.5 4.8 0.7 3.2 0.3 6.4 0.3 9.4 0 1.5-0.2 3-0.4 4.4-0.8 1.4-0.4 2.8-0.9 4.1-1.5 1.3-0.6 2.6-1.4 3.7-2.3 1.1-0.9 2.1-2 3-3.2 0.9-1.2 1.6-2.5 2.2-3.9 0.6-1.4 1-2.8 1.3-4.3 0.3-1.5 0.4-3.1 0.4-4.6v0c-0.2 1.3-0.5 2.5-0.9 3.7s-1 2.3-1.6 3.4c-0.6 1.1-1.3 2.1-2.1 3 -0.8 0.9-1.7 1.7-2.6 2.4 -1.9 1.4-4 2.6-6.3 3.4 -2.3 0.8-4.7 1.3-7.2 1.5C29.2 8.1 27.8 8.2 26.3 8.2z" fill="#008C44"/>
            </g>
            <g transform="translate(60, 0)">
                <path d="M86.4 55.5c-9.5 0-17.9-3.5-23.7-9.3 -2.3-2.3-4.1-5-5.3-7.9 -2-4സി-2.6-10.1-1.8-15.3 1.2-7.6 5.3-14.2 11.2-18.9 4.8-3.8 10.6-5.9 16.8-5.9 9.5 0 17.9 3.5 23.7 9.3 2.3 2.3 4.1 5 5.3 7.9 2 4.8 2.6 10.1 1.8 15.3 -1.2 7.6-5.3 14.2-11.2 18.9C98.4 53.7 92.6 55.5 86.4 55.5z" fill="#D93732"/>
                <path d="M65.9 40c-0.6-2.5-0.9-5.1-0.9-7.7 0-3.3 0.6-6.6 1.8-9.7 1-2.6 2.5-5 4.3-7.1 2.3-2.5 5.1-4.6 8.3-5.9 3-1.2 6.3-1.8 9.6-1.8 3.3 0 6.6 0.6 9.7 1.8 2.6 1 5 2.5 7.1 4.3 2.5 2.3 4.6 5.1 5.9 8.3 1.2 3 1.8 6.3 1.8 9.6" fill="#fff"/>
                <path d="M86.3 8.2c-1.2 0-2.4-0.1-3.6-0.2 -1.1-0.1-2.2-0.2-3.3-0.4 -2.1-0.3-4.1-0.8-6-1.3l-2.2-0.6c-0.8-0.2-1.5-0.4-2.3-0.7 -0.8-0.3-1.5-0.6-2.2-1 -0.7-0.4-1.3-0.7-1.9-1.1 -0.6-0.4-1-0.8-1.5-1.2l-0.8-0.6c-0.5-0.4-1-0.9-1.4-1.4v0c1.2 1 2.5 1.8 3.9 2.6 1.4 0.8 2.8 1.4 4.3 1.9 1.5 0.5 3 0.9 4.6 1.2 1.6 0.3 3.2 0.5 4.8 0.7 3.2 0.3 6.4 0.3 9.4 0 1.5-0.2 3-0.4 4.4-0.8 1.4-0.4 2.8-0.9 4.1-1.5 1.3-0.6 2.6-1.4 3.7-2.3 1.1-0.9 2.1-2 3-3.2 0.9-1.2 1.6-2.5 2.2-3.9 0.6-1.4 1-2.8 1.3-4.3 0.3-1.5 0.4-3.1 0.4-4.6v0c-0.2 1.3-0.5 2.5-0.9 3.7s-1 2.3-1.6 3.4c-0.6 1.1-1.3 2.1-2.1 3 -0.8 0.9-1.7 1.7-2.6 2.4 -1.9 1.4-4 2.6-6.3 3.4 -2.3 0.8-4.7 1.3-7.2 1.5C89.2 8.1 87.8 8.2 86.3 8.2z" fill="#008C44"/>
            </g>
            <g transform="translate(120, 0)">
                <path d="M146.4 55.5c-9.5 0-17.9-3.5-23.7-9.3 -2.3-2.3-4.1-5-5.3-7.9 -2-4.8-2.6-10.1-1.8-15.3 1.2-7.6 5.3-14.2 11.2-18.9 4.8-3.8 10.6-5.9 16.8-5.9 9.5 0 17.9 3.5 23.7 9.3 2.3 2.3 4.1 5 5.3 7.9 2 4.8 2.6 10.1 1.8 15.3 -1.2 7.6-5.3 14.2-11.2 18.9C158.4 53.7 152.6 55.5 146.4 55.5z" fill="#D93732"/>
                <path d="M125.9 40c-0.6-2.5-0.9-5.1-0.9-7.7 0-3.3 0.6-6.6 1.8-9.7 1-2.6 2.5-5 4.3-7.1 2.3-2.5 5.1-4.6 8.3-5.9 3-1.2 6.3-1.8 9.6-1.8 3.3 0 6.6 0.6 9.7 1.8 2.6 1 5 2.5 7.1 4.3 2.5 2.3 4.6 5.1 5.9 8.3 1.2 3 1.8 6.3 1.8 9.6" fill="#fff"/>
                <path d="M146.3 8.2c-1.2 0-2.4-0.1-3.6-0.2 -1.1-0.1-2.2-0.2-3.3-0.4 -2.1-0.3-4.1-0.8-6-1.3l-2.2-0.6c-0.8-0.2-1.5-0.4-2.3-0.7 -0.8-0.3-1.5-0.6-2.2-1 -0.7-0.4-1.3-0.7-1.9-1.1 -0.6-0.4-1-0.8-1.5-1.2l-0.8-0.6c-0.5-0.4-1-0.9-1.4-1.4v0c1.2 1 2.5 1.8 3.9 2.6 1.4 0.8 2.8 1.4 4.3 1.9 1.5 0.5 3 0.9 4.6 1.2 1.6 0.3 3.2 0.5 4.8 0.7 3.2 0.3 6.4 0.3 9.4 0 1.5-0.2 3-0.4 4.4-0.8 1.4-0.4 2.8-0.9 4.1-1.5 1.3-0.6 2.6-1.4 3.7-2.3 1.1-0.9 2.1-2 3-3.2 0.9-1.2 1.6-2.5 2.2-3.9 0.6-1.4 1-2.8 1.3-4.3 0.3-1.5 0.4-3.1 0.4-4.6v0c-0.2 1.3-0.5 2.5-0.9 3.7s-1 2.3-1.6 3.4c-0.6 1.1-1.3 2.1-2.1 3 -0.8 0.9-1.7 1.7-2.6 2.4 -1.9 1.4-4 2.6-6.3 3.4 -2.3 0.8-4.7 1.3-7.2 1.5C149.2 8.1 147.8 8.2 146.3 8.2z" fill="#008C44"/>
            </g>
        </svg>
    )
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

  return (
    <>
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <h1 className="text-xl font-semibold">{i18n.calculator}</h1>
        </div>
      </header>
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>{i18n.labelRollCalculator}</CardTitle>
            <CardDescription>{i18n.labelRollCalculatorDescription}</CardDescription>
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
            <form onSubmit={form.handleSubmit(calculateLabels)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                 <div className="p-4 bg-muted/50 rounded-lg space-y-4">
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
                     <div className="grid gap-2">
                      <Label>{i18n.material} *</Label>
                      <Select onValueChange={handleMaterialChange} value={selectedMaterialId}>
                        <SelectTrigger>
                          <SelectValue placeholder={i18n.selectMaterial} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="manual">{i18n.manualInput}</SelectItem>
                          {materials.map((mat) => (
                            <SelectItem key={mat.id} value={mat.id}>{mat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label>{i18n.labelFormat} *</Label>
                        <Select onValueChange={handleLabelFormatChange} value={selectedLabelFormatId}>
                        <SelectTrigger>
                            <SelectValue placeholder={i18n.selectFormat} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="manual">{i18n.manualInput}</SelectItem>
                            {labelFormats.map((format) => (
                            <SelectItem key={format.id} value={format.id}>{format.name}</SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                    </div>
                 </div>
                 <div className="space-y-4">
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
              </div>
              <div className="flex gap-2 pt-2">
                  <Button type="submit" className="w-full">
                  <CalculatorIcon className="mr-2 h-4 w-4" />
                  {i18n.calculate}
                  </Button>
                  <Button onClick={handleReset} variant="outline" className="w-full" type="button">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      {i18n.reset}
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
                        <h4 className="font-medium">{i18n.exampleTable}</h4>
                        <p className="text-sm text-muted-foreground">
                            {i18n.exampleTableDescription}
                        </p>
                        <ScrollArea className="h-72 rounded-md border">
                            <Table>
                                <TableHeader className="sticky top-0 bg-muted">
                                <TableRow>
                                    <TableHead className="w-[150px]">{i18n.outerDiameter}</TableHead>
                                    <TableHead className="text-right">{i18n.numberOfLabels}</TableHead>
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
             </CardFooter>
           )}
           <CardFooter className="justify-end items-center text-xs text-muted-foreground pt-4">
                <p>Rechner v1.0 by QontrolX © M.Schmidt</p>
                <ThreeTomatoesIcon />
          </CardFooter>
        </Card>
      </main>
    </div>
    </>
  );
}
