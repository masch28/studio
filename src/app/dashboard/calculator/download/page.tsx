
'use client';

import { useState, useEffect } from 'react';
import { getAllMaterials, getAllLabelFormats, getCompanyInfo } from '@/lib/actions';
import type { Material, LabelFormat, CompanyInfo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function DownloadCalculatorPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [labelFormats, setLabelFormats] = useState<LabelFormat[]>([]);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const [materialData, formatData, companyData] = await Promise.all([
        getAllMaterials(),
        getAllLabelFormats(),
        getCompanyInfo(),
      ]);
      setMaterials(materialData);
      setLabelFormats(formatData);
      setCompanyInfo(companyData);
      setLoading(false);
    }
    fetchData();
  }, []);

  const generateHtmlContent = () => {
    const embeddedData = JSON.stringify({ materials, labelFormats });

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
        .btn-outline { border: 1px solid #cbd5e1; background-color: white; }
        .manual-input-highlight { background-color: #eff6ff !important; border-color: #60a5fa !important; }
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
            
            init() {
                this.render();
                this.attachEventListeners();
            },

            validate() {
                const newErrors = {};
                if (!this.data.outerDiameter) newErrors.outerDiameter = 'Außendurchmesser ist ein Pflichtfeld.';
                if (!this.data.coreDiameter) newErrors.coreDiameter = 'Kerndurchmesser ist ein Pflichtfeld.';
                if (!this.data.materialThickness) newErrors.materialThickness = 'Materialstärke ist ein Pflichtfeld.';
                if (!this.data.labelRepeat) newErrors.labelRepeat = 'Etikettenrapport ist ein Pflichtfeld.';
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
                this.data.coreDiameter = '172,4';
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
                        this.data.materialThickness = String(mat.thickness).replace('.', ',');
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
                        this.data.labelRepeat = String(format.length).replace('.', ',');
                         if (this.data.errors.labelRepeat) {
                            delete this.data.errors.labelRepeat;
                        }
                    }
                     this.data.result = null;
                     this.data.exampleData = null;
                    this.render();
                });
            },

            render() {
                const isMaterialManual = this.data.selectedMaterialId === 'manual';
                const isFormatManual = this.data.selectedLabelFormatId === 'manual';
                const errors = this.data.errors;

                const appRoot = document.getElementById('calculator-root');
                appRoot.innerHTML = \`
                <div class="card">
                    <div class="p-6 flex justify-between items-start">
                        <div>
                            <h2 class="text-2xl font-bold">Ellerhold Etikettenrollen-Rechner</h2>
                            <p class="text-sm text-gray-500">Berechnen Sie die verbleibende Anzahl von Etiketten auf einer Anbruchrolle.</p>
                        </div>
                    </div>
                    <div class="p-6 pt-0">
                       <div class="mb-6 p-4 bg-gray-100 rounded-lg flex items-start gap-4">
                           \${MeasurementGraphic()}
                           <div class="text-sm text-gray-600">
                               Hinweis: Der angegebene Wert ist theoretisch, da Abweichungen aufgrund unterschiedlicher Farbschichtdicken oder Schwankungen in der Materialdicke auftreten können. Zum Messen des Außendurchmessers sollte das Maßband stets am äußeren Rand von außen nach außen angelegt werden.
                           </div>
                       </div>
                        <form id="calc-form" class="space-y-4">
                             <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label for="outerDiameter" class="form-label">Außendurchmesser (mm) *</label>
                                    <input id="outerDiameter" class="form-input" placeholder="z.B. 250" value="\${this.data.outerDiameter}" />
                                    \${errors.outerDiameter ? \`<p class="form-error">\${errors.outerDiameter}</p>\` : ''}
                                </div>
                                 <div>
                                    <label for="coreDiameter" class="form-label">Kerndurchmesser (mm) *</label>
                                    <input id="coreDiameter" class="form-input" placeholder="z.B. 172,4" value="\${this.data.coreDiameter}" />
                                     \${errors.coreDiameter ? \`<p class="form-error">\${errors.coreDiameter}</p>\` : ''}
                                </div>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div>
                                    <label for="material-select" class="form-label">Material *</label>
                                    <select id="material-select" class="form-input">
                                        <option value="manual">Manuelle Eingabe</option>
                                        \${this.data.materials.map(mat => \`<option value="\${mat.id}" \${this.data.selectedMaterialId === mat.id ? 'selected' : ''}>\${mat.name}</option>\`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label for="materialThickness" class="form-label">Materialstärke (mm) *</label>
                                    <input id="materialThickness" class="form-input \${isMaterialManual ? 'manual-input-highlight' : 'bg-gray-100'}" placeholder="z.B. 0,15" step="0.001" value="\${this.data.materialThickness}" \${!isMaterialManual ? 'readonly' : ''} />
                                     \${errors.materialThickness ? \`<p class="form-error">\${errors.materialThickness}</p>\` : ''}
                                </div>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div>
                                    <label for="format-select" class="form-label">Etikettenformat *</label>
                                    <select id="format-select" class="form-input">
                                        <option value="manual">Manuelle Eingabe</option>
                                        \${this.data.labelFormats.map(f => \`<option value="\${f.id}" \${this.data.selectedLabelFormatId === f.id ? 'selected' : ''}>\${f.name}</option>\`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label for="labelRepeat" class="form-label">Etikettenrapport (mm) *</label>
                                    <input id="labelRepeat" class="form-input \${isFormatManual ? 'manual-input-highlight' : 'bg-gray-100'}" placeholder="z.B. 101,6" value="\${this.data.labelRepeat}" \${!isFormatManual ? 'readonly' : ''} />
                                     \${errors.labelRepeat ? \`<p class="form-error">\${errors.labelRepeat}</p>\` : ''}
                                </div>
                            </div>
                            <div class="flex gap-2 pt-2">
                                <button type="submit" class="btn btn-primary w-full">Berechnen</button>
                                <button id="reset-btn" type="button" class="btn btn-outline w-full">Zurücksetzen</button>
                            </div>
                        </form>
                    </div>
                     \${(this.data.result !== null || this.data.exampleData) ? \`
                         <div class="p-6 pt-4 border-t">
                            \${this.data.result !== null ? \`
                                <div class="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                    <h4 class="font-bold text-blue-800">Berechnete Etikettenanzahl</h4>
                                    <p class="text-xl font-semibold text-gray-800">\${this.data.result.toLocaleString('de-DE')} Etiketten</p>
                                </div>
                            \` : ''}
                            \${this.data.exampleData ? \`
                                <div class="space-y-2 pt-4 w-full mt-4">
                                    <h4 class="font-medium">Beispieltabelle</h4>
                                    <p class="text-sm text-gray-500">Basierend auf Ihren Angaben.</p>
                                    <div class="h-72 border rounded-md overflow-y-auto">
                                        <table class="w-full">
                                            <thead class="sticky top-0 bg-gray-100">
                                                <tr>
                                                    <th class="p-2 text-left w-1/2">Außendurchmesser</th>
                                                    <th class="p-2 text-right">Etikettenanzahl</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                \${this.data.exampleData.map(item => \`
                                                <tr>
                                                    <td class="p-2 border-t">\${item.diameter.toFixed(2)} mm</td>
                                                    <td class="p-2 border-t text-right font-mono">\${item.labels.toLocaleString('de-DE')}</td>
                                                </tr>
                                                \`).join('')}
                                            </tbody>
                                        </table>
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
            <h1 className="text-xl font-semibold">{'Rechner Download'}</h1>
        </div>
      </header>
       <main className="flex-1 overflow-auto p-4 sm:p-6">
            <Card className="w-full max-w-lg mx-auto">
                <CardHeader>
                    <CardTitle>Offline-Rechner herunterladen</CardTitle>
                    <CardDescription>
                        Laden Sie eine eigenständige Version des Etikettenrollen-Rechners als einzelne HTML-Datei herunter. Ihr Kunde kann diese Datei lokal auf seinem Computer öffnen und verwenden, auch ohne Internetverbindung.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <Button disabled className="w-full">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Daten werden geladen...
                        </Button>
                    ) : (
                        <Button onClick={handleDownload} className="w-full">
                            <Download className="mr-2 h-4 w-4" />
                            Rechner herunterladen
                        </Button>
                    )}
                </CardContent>
            </Card>
       </main>
    </div>
  );
}
