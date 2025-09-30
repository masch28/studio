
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

function MeasurementGraphic() {
  return (
    <div className="w-24 h-24 flex-shrink-0">
      <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        {/* Roll */}
        <circle cx="50" cy="50" r="45" fill="hsl(var(--muted))" stroke="hsl(var(--border))" strokeWidth="2"/>
        {/* Core */}
        <circle cx="50" cy="50" r="15" fill="#FFC700" stroke="#F0B400" strokeWidth="1"/>
        
        {/* Measurement Line */}
        <line x1="5" y1="50" x2="95" y2="50" stroke="hsl(var(--destructive))" strokeWidth="1.5" />
        
        {/* Arrowheads */}
        <path d="M 5 50 L 15 45 M 5 50 L 15 55" stroke="hsl(var(--destructive))" strokeWidth="1.5" fill="none" />
        <path d="M 95 50 L 85 45 M 95 50 L 85 55" stroke="hsl(var(--destructive))" strokeWidth="1.5" fill="none" />
      </svg>
    </div>
  );
}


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
             <Alert variant="default" className="mb-6 flex items-start gap-4">
                <MeasurementGraphic />
                <div className="flex-grow">
                    <AlertTitle>Hinweis</AlertTitle>
                    <AlertDescription>
                        Der angegebene Wert ist theoretisch, da Abweichungen aufgrund unterschiedlicher Farbschichtdicken oder Schwankungen in der Materialdicke auftreten können. Zum Messen des Außendurchmessers sollte das Maßband stets am äußeren Rand von außen nach außen angelegt werden.
                    </AlertDescription>
                </div>
            </Alert>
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
               {result !== null && (
                <Alert className="bg-primary/5 border-primary/20">
                    <Hash className="h-4 w-4" />
                    <AlertTitle className="text-primary font-bold">{i18n.calculatedNumberOfLabels}</AlertTitle>
                    <AlertDescription className="text-xl font-semibold text-foreground">
                        {result.toLocaleString(language === 'de' ? 'de-DE' : 'en-US')} {i18n.labels}
                    </AlertDescription>
                </Alert>
              )}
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
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
