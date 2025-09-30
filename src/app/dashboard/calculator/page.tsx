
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
                <path d="M26.4 55.5C16.9 55.5 8.5 52 2.7 46.2C0.4 43.9 -1.4 40.9 -2.6 37.7C-4.6 32.9 -5.2 27.6 -4.4 22.4C-2.8 14.8 1.3 8.2 7.2 3.5C12 -0.3 17.8 -2.4 24 -2.4C33.5 -2.4 41.9 1.1 47.7 6.9C50 9.2 51.8 12.2 53 15.4C55 20.2 55.6 25.5 54.8 30.7C53.2 38.3 49.1 44.9 43.2 49.6C38.4 53.4 32.6 55.5 26.4 55.5Z" fill="#D93732"/>
                <path d="M3.3 37.6C2.7 35.1 2.4 32.5 2.4 29.9C2.4 26.6 3 23.3 4.2 20.2C5.2 17.6 6.7 15.2 8.5 13.1C10.8 10.6 13.6 8.5 16.8 7.2C19.8 6 23.1 5.4 26.4 5.4C29.7 5.4 33 6 36.1 7.2C38.7 8.2 41.1 9.7 43.2 11.5C45.7 13.8 47.8 16.6 49.1 19.8C50.3 22.8 50.9 26.1 50.9 29.4" fill="white"/>
                <path d="M26.3 8.2C25.1 8.2 23.9 8.1 22.7 7.9C21.6 7.8 20.5 7.6 19.4 7.4C17.3 7.1 15.3 6.6 13.4 6.1L11.2 5.5C10.4 5.3 9.7 5.1 8.9 4.8C8.1 4.5 7.4 4.2 6.7 3.8C6 3.4 5.4 3.1 4.8 2.7C4.2 2.3 3.7 1.9 3.2 1.5L2.4 0.9C1.9 0.5 1.4 0 1 -0.4V-0.4C2.2 0.6 3.5 1.4 4.9 2.2C6.3 3 7.7 3.6 9.2 4.1C10.7 4.6 12.2 5 13.8 5.3C15.4 5.6 17 5.8 18.6 6C21.8 6.3 25 6.3 28 5.9C29.5 5.7 31 5.5 32.4 5.1C33.8 4.7 35.2 4.2 36.5 3.6C37.8 3 39.1 2.2 40.2 1.3C41.3 0.4 42.3 -0.7 43.2 -1.9C44.1 -3.1 44.8 -4.4 45.4 -5.8C46 -7.2 46.4 -8.6 46.7 -10.1C47 -11.6 47.1 -13.2 47.1 -14.7V-14.7C46.9 -13.4 46.6 -12.2 46.2 -11C45.8 -9.8 45.3 -8.6 44.7 -7.5C44.1 -6.4 43.4 -5.4 42.6 -4.5C41.8 -3.6 40.9 -2.8 40 -1.9C38.1 -0.5 36 -0.7 33.7 0.1C31.4 0.9 29 1.4 26.5 1.6C29.2 8.1 27.8 8.2 26.3 8.2Z" fill="#008C44"/>
            </g>
            <g transform="translate(60, 0)">
                <path d="M86.4 55.5C76.9 55.5 68.5 52 62.7 46.2C60.4 43.9 58.6 40.9 57.4 37.7C55.4 32.9 54.8 27.6 55.6 22.4C57.2 14.8 61.3 8.2 67.2 3.5C72 -0.3 77.8 -2.4 84 -2.4C93.5 -2.4 101.9 1.1 107.7 6.9C110 9.2 111.8 12.2 113 15.4C115 20.2 115.6 25.5 114.8 30.7C113.2 38.3 109.1 44.9 103.2 49.6C98.4 53.4 92.6 55.5 86.4 55.5Z" fill="#D93732"/>
                <path d="M63.3 37.6C62.7 35.1 62.4 32.5 62.4 29.9C62.4 26.6 63 23.3 64.2 20.2C65.2 17.6 66.7 15.2 68.5 13.1C70.8 10.6 73.6 8.5 76.8 7.2C79.8 6 83.1 5.4 86.4 5.4C89.7 5.4 93 6 96.1 7.2C98.7 8.2 101.1 9.7 103.2 11.5C105.7 13.8 107.8 16.6 109.1 19.8C110.3 22.8 110.9 26.1 110.9 29.4" fill="white"/>
                <path d="M86.3 8.2C85.1 8.2 83.9 8.1 82.7 7.9C81.6 7.8 80.5 7.6 79.4 7.4C77.3 7.1 75.3 6.6 73.4 6.1L71.2 5.5C70.4 5.3 69.7 5.1 68.9 4.8C68.1 4.5 67.4 4.2 66.7 3.8C66 3.4 65.4 3.1 64.8 2.7C64.2 2.3 63.7 1.9 63.2 1.5L62.4 0.9C61.9 0.5 61.4 0 61 -0.4V-0.4C62.2 0.6 63.5 1.4 64.9 2.2C66.3 3 67.7 3.6 69.2 4.1C70.7 4.6 72.2 5 73.8 5.3C75.4 5.6 77 5.8 78.6 6C81.8 6.3 85 6.3 88 5.9C89.5 5.7 91 5.5 92.4 5.1C93.8 4.7 95.2 4.2 96.5 3.6C97.8 3 99.1 2.2 100.2 1.3C101.3 0.4 102.3 -0.7 103.2 -1.9C104.1 -3.1 104.8 -4.4 105.4 -5.8C106 -7.2 106.4 -8.6 106.7 -10.1C107 -11.6 107.1 -13.2 107.1 -14.7V-14.7C106.9 -13.4 106.6 -12.2 106.2 -11C105.8 -9.8 105.3 -8.6 104.7 -7.5C104.1 -6.4 103.4 -5.4 102.6 -4.5C101.8 -3.6 100.9 -2.8 100 -1.9C98.1 -0.5 96 -0.7 93.7 0.1C91.4 0.9 89 1.4 86.5 1.6C89.2 8.1 87.8 8.2 86.3 8.2Z" fill="#008C44"/>
            </g>
            <g transform="translate(120, 0)">
                <path d="M146.4 55.5C136.9 55.5 128.5 52 122.7 46.2C120.4 43.9 118.6 40.9 117.4 37.7C115.4 32.9 114.8 27.6 115.6 22.4C117.2 14.8 121.3 8.2 127.2 3.5C132 -0.3 137.8 -2.4 144 -2.4C153.5 -2.4 161.9 1.1 167.7 6.9C170 9.2 171.8 12.2 173 15.4C175 20.2 175.6 25.5 174.8 30.7C173.2 38.3 169.1 44.9 163.2 49.6C158.4 53.4 152.6 55.5 146.4 55.5Z" fill="#D93732"/>
                <path d="M123.3 37.6C122.7 35.1 122.4 32.5 122.4 29.9C122.4 26.6 123 23.3 124.2 20.2C125.2 17.6 126.7 15.2 128.5 13.1C130.8 10.6 133.6 8.5 136.8 7.2C139.8 6 143.1 5.4 146.4 5.4C149.7 5.4 153 6 156.1 7.2C158.7 8.2 161.1 9.7 163.2 11.5C165.7 13.8 167.8 16.6 169.1 19.8C170.3 22.8 170.9 26.1 170.9 29.4" fill="white"/>
                <path d="M146.3 8.2C145.1 8.2 143.9 8.1 142.7 7.9C141.6 7.8 140.5 7.6 139.4 7.4C137.3 7.1 135.3 6.6 133.4 6.1L131.2 5.5C130.4 5.3 129.7 5.1 128.9 4.8C128.1 4.5 127.4 4.2 126.7 3.8C126 3.4 125.4 3.1 124.8 2.7C124.2 2.3 123.7 1.9 123.2 1.5L122.4 0.9C121.9 0.5 121.4 0 121 -0.4V-0.4C122.2 0.6 123.5 1.4 124.9 2.2C126.3 3 127.7 3.6 129.2 4.1C130.7 4.6 132.2 5 133.8 5.3C135.4 5.6 137 5.8 138.6 6C141.8 6.3 145 6.3 148 5.9C149.5 5.7 151 5.5 152.4 5.1C153.8 4.7 155.2 4.2 156.5 3.6C157.8 3 159.1 2.2 160.2 1.3C161.3 0.4 162.3 -0.7 163.2 -1.9C164.1 -3.1 164.8 -4.4 165.4 -5.8C166 -7.2 166.4 -8.6 166.7 -10.1C167 -11.6 167.1 -13.2 167.1 -14.7V-14.7C166.9 -13.4 166.6 -12.2 166.2 -11C165.8 -9.8 165.3 -8.6 164.7 -7.5C164.1 -6.4 163.4 -5.4 162.6 -4.5C161.8 -3.6 160.9 -2.8 160 -1.9C158.1 -0.5 156 -0.7 153.7 0.1C151.4 0.9 149 1.4 146.5 1.6C149.2 8.1 147.8 8.2 146.3 8.2Z" fill="#008C44"/>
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
