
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

function TomatoIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="inline-block ml-2">
            <path d="M89.3921 50.0024C89.3921 71.7483 71.7458 89.3946 50.0001 89.3946C28.2543 89.3946 10.608 71.7483 10.608 50.0024C10.608 28.2566 28.2543 10.6102 50.0001 10.6102C71.7458 10.6102 89.3921 28.2566 89.3921 50.0024Z" fill="#D93732"/>
            <path d="M49.9999 10.6102C48.4042 15.115 42.4287 23.3638 38.6186 26.104C33.1118 30.0163 29.3516 31.7214 27.2882 32.186C25.2248 32.6506 25.2248 35.4907 27.2882 35.9553C29.3516 36.4199 33.1118 38.125 38.6186 42.0373C42.4287 44.7775 48.4042 53.0263 49.9999 57.5311C51.5956 53.0263 57.5711 44.7775 61.3812 42.0373C66.888 38.125 70.6482 36.4199 72.7116 35.9553C74.775 35.4907 74.775 32.6506 72.7116 32.186C70.6482 31.7214 66.888 30.0163 61.3812 26.104C57.5711 23.3638 51.5956 15.115 49.9999 10.6102Z" fill="#008C44"/>
            <path d="M49.9999 10.6102C48.4042 15.115 42.4287 23.3638 38.6186 26.104C33.1118 30.0163 29.3516 31.7214 27.2882 32.186" stroke="black" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M49.9999 10.6102C51.5956 15.115 57.5711 23.3638 61.3812 26.104C66.888 30.0163 70.6482 31.7214 72.7116 32.186" stroke="black" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M27.2882 35.9553C29.3516 36.4199 33.1118 38.125 38.6186 42.0373C42.4287 44.7775 48.4042 53.0263 49.9999 57.5311" stroke="black" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M72.7116 35.9553C70.6482 36.4199 66.888 38.125 61.3812 42.0373C57.5711 44.7775 51.5956 53.0263 49.9999 57.5311" stroke="black" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M88.0165 37.2217C91.5685 43.1558 91.5685 56.849 88.0165 62.7831C84.4646 68.7172 78.4316 73.1147 71.4939 75.3341C64.5562 77.5535 57.1718 77.5535 50.2341 75.3341C43.2964 73.1147 37.2633 68.7172 33.7114 62.7831L34.0976 62.188C37.5818 67.8768 43.3933 72.1068 50.0001 74.2238C56.6068 76.3408 63.6391 76.3408 70.2458 74.2238C76.8525 72.1068 82.6641 67.8768 86.1483 62.188L86.5345 62.7831C82.9825 56.849 82.9825 43.1558 86.5345 37.2217C90.0864 31.2876 96.1195 26.8901 103.057 24.6707C110.002 22.4513 117.379 22.4513 124.317 24.6707" stroke="black" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12.7314 62.7831C9.17941 56.849 9.17941 43.1558 12.7314 37.2217C16.2833 31.2876 22.3164 26.8901 29.2541 24.6707C36.1918 22.4513 43.5682 22.4513 50.5059 24.6707" stroke="black" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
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
                <TomatoIcon />
          </CardFooter>
        </Card>
      </main>
    </div>
    </>
  );
}
