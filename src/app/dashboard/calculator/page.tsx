
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useI18n } from '@/hooks/use-i18n';
import { Calculator as CalculatorIcon, Hash, RotateCcw, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getAllMaterials, getAllLabelFormats } from '@/lib/actions';
import type { Material, LabelFormat } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function CalculatorPage() {
  const { i18n, language } = useI18n();
  const [outerDiameter, setOuterDiameter] = useState('');
  const [coreDiameter, setCoreDiameter] = useState('172.4');
  const [materialThickness, setMaterialThickness] = useState('');
  const [labelRepeat, setLabelRepeat] = useState('');
  const [result, setResult] = useState<number | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [labelFormats, setLabelFormats] = useState<LabelFormat[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('manual');
  const [selectedLabelFormatId, setSelectedLabelFormatId] = useState<string>('manual');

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
      setMaterialThickness('');
    } else {
      const selectedMat = materials.find(m => m.id === materialId);
      if (selectedMat) {
        setMaterialThickness(String(selectedMat.thickness));
      }
    }
    setResult(null);
  }
  
  const handleLabelFormatChange = (formatId: string) => {
    setSelectedLabelFormatId(formatId);
    if (formatId === 'manual') {
      setLabelRepeat('');
    } else {
      const selectedFormat = labelFormats.find(f => f.id === formatId);
      if (selectedFormat) {
        setLabelRepeat(String(selectedFormat.length));
      }
    }
    setResult(null);
  }

  const calculateLabels = () => {
    const od = parseFloat(outerDiameter.replace(',', '.'));
    const cd = parseFloat(coreDiameter.replace(',', '.'));
    const mt = parseFloat(materialThickness.replace(',', '.'));
    const lr = parseFloat(labelRepeat.replace(',', '.'));

    if (isNaN(od) || isNaN(cd) || isNaN(mt) || isNaN(lr) || mt === 0 || lr === 0) {
      setResult(null);
      return;
    }

    // Convert all inputs to meters for calculation consistency, assuming inputs are in mm
    const od_m = od / 1000;
    const cd_m = cd / 1000;
    const mt_m = mt / 1000;
    const lr_m = lr / 1000;

    const materialLength = (Math.PI * (Math.pow(od_m, 2) - Math.pow(cd_m, 2))) / (4 * mt_m);
    
    if (materialLength <= 0) {
        setResult(0);
        return;
    }

    const numberOfLabels = Math.floor(materialLength / lr_m);
    setResult(numberOfLabels);
  };

  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<string>>) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value);
      setResult(null);
  }
  
  const handleReset = () => {
    setOuterDiameter('');
    setMaterialThickness('');
    setLabelRepeat('');
    setResult(null);
    setSelectedMaterialId('manual');
    setSelectedLabelFormatId('manual');
  };
  
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculateLabels();
  };


  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          <h1 className="text-xl font-semibold">{i18n.calculator}</h1>
        </div>
      </header>
      <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>{i18n.labelRollCalculator}</CardTitle>
            <CardDescription>{i18n.labelRollCalculatorDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFormSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="outerDiameter">{i18n.outerDiameter} (mm) *</Label>
                  <Input id="outerDiameter" type="number" placeholder="z.B. 250" value={outerDiameter} onChange={handleInputChange(setOuterDiameter)} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="coreDiameter">{i18n.coreDiameter} (mm)</Label>
                  <Input id="coreDiameter" type="number" placeholder="z.B. 172.4" value={coreDiameter} onChange={handleInputChange(setCoreDiameter)} required />
                </div>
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
                <div className="grid gap-2">
                  <Label htmlFor="materialThickness">{i18n.materialThickness} (mm) *</Label>
                  <Input 
                    id="materialThickness" 
                    type="number" 
                    placeholder="z.B. 0.15" 
                    step="0.001" 
                    value={materialThickness} 
                    onChange={handleInputChange(setMaterialThickness)}
                    readOnly={selectedMaterialId !== 'manual'}
                    className={selectedMaterialId !== 'manual' ? 'bg-muted' : ''}
                    required
                  />
                </div>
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
                  <div className="grid gap-2">
                  <Label htmlFor="labelRepeat">{i18n.labelRepeat} (mm) *</Label>
                  <Input 
                      id="labelRepeat" 
                      type="number" 
                      placeholder="z.B. 101.6" 
                      value={labelRepeat} 
                      onChange={handleInputChange(setLabelRepeat)} 
                      readOnly={selectedLabelFormatId !== 'manual'}
                      className={selectedLabelFormatId !== 'manual' ? 'bg-muted' : ''}
                      required
                  />
                  </div>
              </div>
              <div className="flex gap-2">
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
            {result !== null && (
              <>
                <Alert className="bg-primary/5 border-primary/20 mt-6">
                    <Hash className="h-4 w-4" />
                    <AlertTitle className="text-primary font-bold">{i18n.calculatedNumberOfLabels}</AlertTitle>
                    <AlertDescription className="text-xl font-semibold text-foreground">
                        {result.toLocaleString(language === 'de' ? 'de-DE' : 'en-US')} {i18n.labels}
                    </AlertDescription>
                </Alert>
                <Alert variant="default" className="mt-4">
                    <div className="flex items-start gap-4">
                        <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <div className="flex-grow">
                            <AlertTitle>Hinweis</AlertTitle>
                            <AlertDescription className="text-xs">
                                Der ermittelte Wert ist theoretisch, da Abweichungen aufgrund unterschiedlicher Farbschichtdicken oder Schwankungen in der Materialdicke auftreten können. Zum Messen des Rollenaußendurchmessers sollte das Lineal stets am Pappkern angelegt werden.
                            </AlertDescription>
                        </div>
                        <div className="flex-shrink-0">
                            <svg width="150" height="100" viewBox="0 0 150 100" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <filter id="drop-shadow" x="-50%" y="-50%" width="200%" height="200%">
                                    <feDropShadow dx="1" dy="1" stdDeviation="1" floodColor="#000000" floodOpacity="0.2"/>
                                    </filter>
                                </defs>
                                <circle cx="50" cy="50" r="48" fill="#a4bddf"/>
                                <circle cx="50" cy="50" r="28" fill="#f5d34f" style={{filter: 'url(#drop-shadow)'}} />
                                <circle cx="50" cy="50" r="25" fill="hsl(var(--card))"/>
                                <line x1="75" y1="50" x2="130" y2="50" stroke="red" strokeWidth="2"/>
                                <path d="M 130 45 L 140 45 L 140 55 L 130 55 Z" fill="red"/>
                                <circle cx="140" cy="50" r="5" fill="red"/>
                            </svg>
                        </div>
                    </div>
                </Alert>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
