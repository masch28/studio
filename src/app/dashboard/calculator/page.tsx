
'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/hooks/use-i18n';
import { Calculator as CalculatorIcon, Hash, RotateCcw, Info, Printer, Download, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getAllMaterials, getAllLabelFormats } from '@/lib/actions';
import type { Material, LabelFormat } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { QontrolXLogo } from '@/components/qontrolx-logo';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { translations } from '@/lib/i18n';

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
  const [loading, setLoading] = useState(true);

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
      setLoading(true);
      const [materialData, formatData] = await Promise.all([
        getAllMaterials(),
        getAllLabelFormats(),
      ]);
      setMaterials(materialData.filter(m => m.isActive));
      setLabelFormats(formatData.filter(f => f.isActive));
      setLoading(false);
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
        form.clearErrors('materialThickness');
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
        form.clearErrors('labelRepeat');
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

  const generateHtmlContent = () => {
    const embeddedData = JSON.stringify({ materials, labelFormats, translations });

    return `
<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ellerhold Etikettenrollen-Rechner</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { font-family: Inter, sans-serif; background-color: #f8fafc; }
        .card { background-color: white; border-radius: 0.5rem; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px 0 rgba(0,0,0,0.06); }
        .form-input { display: block; width: 100%; border-radius: 0.375rem; border: 1px solid #cbd5e1; padding: 0.5rem 0.75rem; }
        .form-input:focus { outline: 2px solid transparent; outline-offset: 2px; border-color: #3b82f6; box-shadow: 0 0 0 2px #3b82f6; }
        .form-label { display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.5rem;}
        .form-error { color: #ef4444; font-size: 0.875rem; margin-top: 0.5rem; }
        .btn { display: inline-flex; items-center; justify-content: center; padding: 0.5rem 1rem; border-radius: 0.375rem; font-weight: 500; }
        .btn-primary { background-color: #2563eb; color: white; }
        .btn-primary:hover { background-color: #1d4ed8; }
        .btn-outline { border: 1px solid #cbd5e1; background-color: white; }
        .btn-outline:hover { background-color: #f1f5f9; }
        .btn-ghost { background-color: transparent; border-color: transparent; }
        .btn-ghost:hover { background-color: #f1f5f9; }
        .manual-input-highlight { background-color: #eff6ff !important; border-color: #60a5fa !important; }
        .table-container { position: relative; }
        .table-container::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            height: 2rem;
            background: linear-gradient(to top, white, transparent);
            pointer-events: none;
        }
        .scrollable-table {
          scrollbar-width: thin;
          scrollbar-color: #a0aec0 #f7fafc;
        }
        .scrollable-table::-webkit-scrollbar {
          width: 8px;
        }
        .scrollable-table::-webkit-scrollbar-track {
          background: #f7fafc;
        }
        .scrollable-table::-webkit-scrollbar-thumb {
          background-color: #a0aec0;
          border-radius: 4px;
          border: 2px solid #f7fafc;
        }
    </style>
</head>
<body class="p-4 sm:p-8">
    <div id="calculator-root" class="w-full max-w-4xl mx-auto"></div>

    <script>
        const embeddedData = ${embeddedData};

        const MeasurementGraphic = () => \`
            <div class="w-24 h-24 flex-shrink-0">
               <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="45" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="2"/>
                <circle cx="50" cy="50" r="15" fill="white" stroke="#facc15" stroke-width="3"/>
                <line x1="5" y1="50" x2="95" y2="50" stroke="#ef4444" stroke-width="1.5" />
                <path d="M 5 50 L 15 45 M 5 50 L 15 55" stroke="#ef4444" stroke-width="1.5" fill="none" />
                <path d="M 95 50 L 85 45 M 95 50 L 85 55" stroke="#ef4444" stroke-width="1.5" fill="none" />
              </svg>
            </div>
        \`;

        const CalculatorApp = {
            data: {
                ...embeddedData,
                language: 'de',
                result: null,
                exampleData: null,
                selectedMaterialId: 'manual',
                selectedLabelFormatId: 'manual',
                outerDiameter: '',
                coreDiameter: '172,4',
                materialThickness: '',
                labelRepeat: '',
                errors: {},
            },

            get i18n() {
                return this.data.translations[this.data.language];
            },
            
            init() {
                this.render();
            },

            validate() {
                const newErrors = {};
                if (!this.data.outerDiameter) newErrors.outerDiameter = this.i18n.outerDiameter + this.i18n.isRequired;
                if (!this.data.coreDiameter) newErrors.coreDiameter = this.i18n.coreDiameter + this.i18n.isRequired;
                if (!this.data.materialThickness) newErrors.materialThickness = this.i18n.materialThickness + this.i18n.isRequired;
                if (!this.data.labelRepeat) newErrors.labelRepeat = this.i18n.labelRepeat + this.i18n.isRequired;
                this.data.errors = newErrors;
                return Object.keys(newErrors).length === 0;
            },

            calculateLabelsForDiameter(diameter, cd, mt, lr) {
                const od_m = diameter / 1000;
                const cd_m = cd / 1000;
                const mt_m = mt / 1000;
                const lr_m = lr / 1000;

                const materialLength = (Math.PI * (Math.pow(od_m, 2) - Math.pow(cd_m, 2))) / (4 * mt_m);
                return materialLength <= 0 ? 0 : Math.floor(materialLength / lr_m);
            },
            
            calculate() {
                if (!this.validate()) {
                    this.render();
                    return;
                }

                const od = parseFloat(this.data.outerDiameter.replace(',', '.'));
                const cd = parseFloat(this.data.coreDiameter.replace(',', '.'));
                const mt = parseFloat(this.data.materialThickness.replace(',', '.'));
                const lr = parseFloat(this.data.labelRepeat.replace(',', '.'));

                if (isNaN(od) || isNaN(cd) || isNaN(mt) || isNaN(lr) || mt === 0 || lr === 0) {
                    this.data.result = null;
                    this.data.exampleData = null;
                    this.render();
                    return;
                }

                this.data.result = this.calculateLabelsForDiameter(od, cd, mt, lr);
                
                const examples = [];
                for (let diameter = 172; diameter <= 600; diameter += 10) {
                    examples.push({
                        diameter,
                        labels: this.calculateLabelsForDiameter(diameter, cd, mt, lr)
                    });
                }
                this.data.exampleData = examples;
                this.render();
            },

            reset() {
                this.data.result = null;
                this.data.exampleData = null;
                this.data.outerDiameter = '';
                this.data.coreDiameter = this.data.language === 'de' ? '172,4' : '172.4';
                this.data.materialThickness = '';
                this.data.labelRepeat = '';
                this.data.selectedMaterialId = 'manual';
                this.data.selectedLabelFormatId = 'manual';
                this.data.errors = {};
                this.render();
            },

            attachEventListeners() {
                document.getElementById('calc-form').addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.calculate();
                });
                 document.getElementById('reset-btn').addEventListener('click', () => this.reset());

                ['outerDiameter', 'coreDiameter', 'materialThickness', 'labelRepeat'].forEach(id => {
                    document.getElementById(id).addEventListener('input', (e) => {
                        this.data[id] = e.target.value;
                        this.data.result = null;
                        this.data.exampleData = null;
                        if(this.data.errors[id]) {
                            delete this.data.errors[id];
                            this.render();
                        }
                    });
                });

                document.getElementById('material-select').addEventListener('change', (e) => {
                    this.data.selectedMaterialId = e.target.value;
                    if (e.target.value === 'manual') {
                        this.data.materialThickness = '';
                    } else {
                        const mat = this.data.materials.find(m => m.id === e.target.value);
                        this.data.materialThickness = String(mat.thickness).replace('.', this.data.language === 'de' ? ',' : '.');
                         if (this.data.errors.materialThickness) {
                            delete this.data.errors.materialThickness;
                        }
                    }
                     this.data.result = null;
                     this.data.exampleData = null;
                    this.render();
                });

                document.getElementById('format-select').addEventListener('change', (e) => {
                    this.data.selectedLabelFormatId = e.target.value;
                    if (e.target.value === 'manual') {
                        this.data.labelRepeat = '';
                    } else {
                        const format = this.data.labelFormats.find(f => f.id === e.target.value);
                        this.data.labelRepeat = String(format.length).replace('.', this.data.language === 'de' ? ',' : '.');
                         if (this.data.errors.labelRepeat) {
                            delete this.data.errors.labelRepeat;
                        }
                    }
                     this.data.result = null;
                     this.data.exampleData = null;
                    this.render();
                });

                document.getElementById('lang-toggle').addEventListener('click', () => {
                    this.data.language = this.data.language === 'de' ? 'en' : 'de';
                    this.data.coreDiameter = this.data.language === 'de' ? '172,4' : '172.4';
                    this.render();
                });
            },

            render() {
                const isMaterialManual = this.data.selectedMaterialId === 'manual';
                const isFormatManual = this.data.selectedLabelFormatId === 'manual';
                const errors = this.data.errors;
                const i18n = this.i18n;
                const decimalSeparator = this.data.language === 'de' ? ',' : '.';
                const odPlaceholder = this.data.language === 'de' ? 'z.B. 250' : 'e.g. 250';
                const cdPlaceholder = this.data.language === 'de' ? 'z.B. 172,4' : 'e.g. 172.4';
                const mtPlaceholder = this.data.language === 'de' ? 'z.B. 0,15' : 'e.g. 0.15';
                const lrPlaceholder = this.data.language === 'de' ? 'z.B. 101,6' : 'e.g. 101.6';

                const appRoot = document.getElementById('calculator-root');
                appRoot.innerHTML = \`
                <div class="card">
                    <div class="p-6 flex justify-between items-start">
                        <div>
                            <h2 class="text-2xl font-bold">\${i18n.labelRollCalculator}</h2>
                            <p class="text-sm text-gray-500">\${i18n.labelRollCalculatorDescription}</p>
                        </div>
                        <button id="lang-toggle" class="btn btn-ghost h-9 w-9 text-sm font-bold flex items-center justify-center">\${this.data.language.toUpperCase()}</button>
                    </div>
                    <div class="p-6 pt-0">
                       <div class="mb-6 p-4 bg-gray-100 rounded-lg flex items-start gap-4">
                           \${MeasurementGraphic()}
                           <div class="text-sm text-gray-600">
                               \${i18n.calculatorHint}
                           </div>
                       </div>
                        <form id="calc-form" class="space-y-4">
                             <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label for="outerDiameter" class="form-label">\${i18n.outerDiameter} (mm) *</label>
                                    <input id="outerDiameter" class="form-input" placeholder="\${odPlaceholder}" value="\${this.data.outerDiameter}" />
                                    \${errors.outerDiameter ? \`<p class="form-error">\${errors.outerDiameter}</p>\` : ''}
                                </div>
                                 <div>
                                    <label for="coreDiameter" class="form-label">\${i18n.coreDiameter} (mm) *</label>
                                    <input id="coreDiameter" class="form-input" placeholder="\${cdPlaceholder}" value="\${this.data.coreDiameter}" />
                                     \${errors.coreDiameter ? \`<p class="form-error">\${errors.coreDiameter}</p>\` : ''}
                                </div>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div>
                                    <label for="material-select" class="form-label">\${i18n.material} *</label>
                                    <select id="material-select" class="form-input">
                                        <option value="manual">\${i18n.manualInput}</option>
                                        \${this.data.materials.filter(m => m.isActive).map(mat => \`<option value="\${mat.id}" \${this.data.selectedMaterialId === mat.id ? 'selected' : ''}>\${mat.name}</option>\`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label for="materialThickness" class="form-label">\${i18n.materialThickness} (mm) *</label>
                                    <input id="materialThickness" class="form-input \${isMaterialManual ? 'manual-input-highlight' : 'bg-gray-100'}" placeholder="\${mtPlaceholder}" step="0.001" value="\${this.data.materialThickness}" \${!isMaterialManual ? 'readonly' : ''} />
                                     \${errors.materialThickness ? \`<p class="form-error">\${errors.materialThickness}</p>\` : ''}
                                </div>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div>
                                    <label for="format-select" class="form-label">\${i18n.labelFormat} *</label>
                                    <select id="format-select" class="form-input">
                                        <option value="manual">\${i18n.manualInput}</option>
                                        \${this.data.labelFormats.filter(f => f.isActive).map(f => \`<option value="\${f.id}" \${this.data.selectedLabelFormatId === f.id ? 'selected' : ''}>\${f.name}</option>\`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label for="labelRepeat" class="form-label">\${i18n.labelRepeat} (mm) *</label>
                                    <input id="labelRepeat" class="form-input \${isFormatManual ? 'manual-input-highlight' : 'bg-gray-100'}" placeholder="\${lrPlaceholder}" value="\${this.data.labelRepeat}" \${!isFormatManual ? 'readonly' : ''} />
                                     \${errors.labelRepeat ? \`<p class="form-error">\${errors.labelRepeat}</p>\` : ''}
                                </div>
                            </div>
                            <div class="flex gap-2 pt-2">
                                <button type="submit" class="btn btn-primary w-full">\${i18n.calculate}</button>
                                <button id="reset-btn" type="button" class="btn btn-outline w-full">\${i18n.reset}</button>
                            </div>
                        </form>
                    </div>
                     \${(this.data.result !== null || this.data.exampleData) ? \`
                         <div class="p-6 pt-4 border-t">
                            \${this.data.result !== null ? \`
                                <div class="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                    <h4 class="font-bold text-blue-800">\${i18n.calculatedNumberOfLabels}</h4>
                                    <p class="text-xl font-semibold text-gray-800">\${this.data.result.toLocaleString(this.data.language + '-' + this.data.language.toUpperCase())} \${i18n.labels}</p>
                                </div>
                            \` : ''}
                            \${this.data.exampleData ? \`
                                <div class="space-y-2 pt-4 w-full mt-4">
                                    <h4 class="font-medium">\${i18n.exampleTable}</h4>
                                    <p class="text-sm text-gray-500">\${i18n.exampleTableDescription}</p>
                                    <div class="h-72 border rounded-md table-container">
                                        <div class="overflow-y-auto h-full scrollable-table">
                                            <table class="w-full">
                                                <thead class="sticky top-0 bg-gray-100">
                                                    <tr>
                                                        <th class="p-2 text-left w-1/2">\${i18n.outerDiameter}</th>
                                                        <th class="p-2 text-right">\${i18n.numberOfLabels}</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    \${this.data.exampleData.map(item => \`
                                                    <tr>
                                                        <td class="p-2 border-t">\${item.diameter.toFixed(2)} mm</td>
                                                        <td class="p-2 border-t text-right font-mono">\${item.labels.toLocaleString(this.data.language + '-' + this.data.language.toUpperCase())}</td>
                                                    </tr>
                                                    \`).join('')}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            \` : ''}
                         </div>
                    \` : ''}
                    <div class="p-6 text-right text-xs text-gray-400">
                        <p>Rechner v1.0 by QontrolX © M.Schmidt</p>
                    </div>
                </div>
                \`;

                // Re-attach listeners after re-rendering
                this.attachEventListeners();
            }
        };

        document.addEventListener('DOMContentLoaded', () => {
            CalculatorApp.init();
        });
    </script>
</body>
</html>
`;
  };

  const handleDownload = () => {
    const htmlContent = generateHtmlContent();
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Etikettenrollen-Rechner.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };


  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">{i18n.labelRollCalculator}</h1>
        </div>
        <Button onClick={handleDownload} variant="outline" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Download Offline Version
        </Button>
      </header>
       <main className="flex-1 overflow-auto p-4 sm:p-6">
        <Card className="w-full max-w-4xl mx-auto">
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
            <form onSubmit={form.handleSubmit(calculateLabels)} className="space-y-4">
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
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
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
                            className={cn(
                                'transition-all',
                                selectedMaterialId !== 'manual' ? 'bg-muted' : 'bg-background ring-2 ring-primary/50'
                            )}
                            {...field}
                            onChange={(e) => {field.onChange(e); setResult(null); setExampleData(null);}}
                          />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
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
                              className={cn(
                                  'transition-all',
                                  selectedLabelFormatId !== 'manual' ? 'bg-muted' : 'bg-background ring-2 ring-primary/50'
                              )}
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
                        <div className="h-72 rounded-md border table-container">
                            <ScrollArea className="h-full">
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
                    </div>
                )}
             </CardFooter>
           )}
           <CardFooter className="justify-end items-center text-xs text-muted-foreground pt-4">
                <p>Rechner v1.0 by QontrolX © M.Schmidt</p>
          </CardFooter>
        </Card>
    </main>
    </div>
  );
}
