

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, parse, add, isValid } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
import React, { useEffect, useState, useCallback } from 'react';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetFooter, SheetClose, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { PlantSystem, Person, PlantSystemFormData, Corporation, InspectionMethodObject, FrequencyOption } from '@/lib/types';
import { createSystemAction, updateSystemAction, getAllPeople, getAllCorporations, getAllInspectionMethods } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { ImageDropzone } from './image-dropzone';
import { Textarea } from './ui/textarea';
import { useI18n } from '@/hooks/use-i18n';
import { GAUGE_FREQUENCIES, PLANT_INSPECTION_TYPES } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Separator } from './ui/separator';
import { PdfDropzone } from './pdf-dropzone';
import { MultiPdfDropzone } from './multi-pdf-dropzone';

const systemFormSchema = z.object({
  internalId: z.string().min(1, 'Interne ID ist erforderlich.'),
  name: z.string().min(1, 'Anlagenname ist erforderlich.'),
  type: z.string().min(1, 'Anlagentyp ist erforderlich.'),
  location: z.string().min(1, 'Standort ist erforderlich.'),
  manufacturer: z.string().min(1, 'Hersteller ist erforderlich.'),
  operator: z.string().min(1, 'Betreiber ist erforderlich.'),
  manufacturerId: z.string().optional(),
  constructionYear: z.coerce.number().optional().nullable(),
  commissioningDate: z.date().optional().nullable(),
  lastInspectionDate: z.date({ required_error: 'Letzte Prüfung ist erforderlich.' }),
  lastInspectionResult: z.string().optional(),
  inspectionInterval: z.enum(GAUGE_FREQUENCIES, { required_error: 'Prüfintervall ist erforderlich.'}),
  inspectionType: z.enum(PLANT_INSPECTION_TYPES, { required_error: 'Prüftyp ist erforderlich.'}),
  inspectionMethod: z.string().optional(),
  inspectionDocumentUrl: z.string().optional(),
  systemDocuments: z.array(z.object({
    url: z.string(),
    name: z.string(),
    uploadedAt: z.string(),
    uploadedBy: z.string(),
  })).optional(),
  responsibleId: z.string().min(1, 'Verantwortlicher ist erforderlich.'),
  inspectorId: z.string().optional(),
  notes: z.string().optional(),
  imageUrl: z.string().optional(),
  pressureVesselInspections: z.object({
    internal: z.object({ lastDate: z.date().optional().nullable(), interval: z.enum(GAUGE_FREQUENCIES).optional() }).optional(),
    external: z.object({ lastDate: z.date().optional().nullable(), interval: z.enum(GAUGE_FREQUENCIES).optional(), inspectorId: z.string().optional() }).optional(),
    strength: z.object({ lastDate: z.date().optional().nullable(), interval: z.enum(GAUGE_FREQUENCIES).optional() }).optional(),
  }).optional(),
  manualNextInspectionDate: z.date().optional().nullable(),
});

interface SystemFormProps {
  system?: PlantSystem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const DatePicker = ({ value, onChange, disabled }: { value?: Date | null, onChange: (date?: Date | null) => void, disabled?: boolean }) => {
    const { language } = useI18n();
    const locale = language === 'de' ? de : enUS;
    const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState(value ? format(value, dateFormat) : '');
    
    useEffect(() => {
        setInputValue(value ? format(value, dateFormat) : '');
    }, [value, dateFormat]);

    const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let value = e.target.value.replace(/[^0-9]/g, '');

      if (language === 'de') {
          if (value.length > 2 && value.length <= 4) {
              value = `${value.slice(0, 2)}.${value.slice(2)}`;
          } else if (value.length > 4) {
              value = `${value.slice(0, 2)}.${value.slice(2, 4)}.${value.slice(4, 8)}`;
          }
      } else { // en-US
          if (value.length > 2 && value.length <= 4) {
              value = `${value.slice(0, 2)}/${value.slice(2)}`;
          } else if (value.length > 4) {
              value = `${value.slice(0, 2)}/${value.slice(2, 4)}/${value.slice(4, 8)}`;
          }
      }

      setInputValue(value.slice(0, 10));

      const parsedDate = parse(value, dateFormat, new Date());
      if (isValid(parsedDate) && value.length === 10) {
        onChange(parsedDate);
      }
    };
    
    const handleDateInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const rawValue = e.target.value;
        const parsedDate = parse(rawValue, dateFormat, new Date());
        if (isValid(parsedDate)) {
            onChange(parsedDate);
            setInputValue(format(parsedDate, dateFormat));
        } else if (!rawValue) {
            onChange(null);
            setInputValue('');
        } else {
            setInputValue(rawValue);
        }
    };
    
    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <div className="relative">
                <Input
                    value={inputValue}
                    onChange={handleDateInputChange}
                    onBlur={handleDateInputBlur}
                    placeholder={dateFormat}
                    className="bg-input pr-10"
                    disabled={disabled}
                />
                <PopoverTrigger asChild>
                    <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Open calendar" disabled={disabled}>
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    </Button>
                </PopoverTrigger>
            </div>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={value || undefined}
                    onSelect={(date) => {
                        onChange(date);
                        setIsOpen(false);
                    }}
                    initialFocus
                    locale={locale}
                />
            </PopoverContent>
        </Popover>
    );
};

function SystemFormBody({
  system,
  onSuccess,
  onOpenChange,
}: {
  system?: PlantSystem;
  onSuccess?: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const { i18n } = useI18n();
  const isEditMode = !!system;
  const [people, setPeople] = useState<Person[]>([]);
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [inspectionMethods, setInspectionMethods] = useState<InspectionMethodObject[]>([]);
  const [loading, setLoading] = useState(true);

  const form = useForm<PlantSystemFormData>({
    resolver: zodResolver(systemFormSchema),
  });

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    const [peopleData, corporationsData, inspectionMethodsData] = await Promise.all([
      getAllPeople(),
      getAllCorporations(),
      getAllInspectionMethods(),
    ]);
    peopleData.sort((a, b) => a.name.localeCompare(b.name));
    corporationsData.sort((a, b) => a.name.localeCompare(b.name));
    inspectionMethodsData.sort((a, b) => a.name.localeCompare(b.name));
    setPeople(peopleData);
    setCorporations(corporationsData);
    setInspectionMethods(inspectionMethodsData);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (loading) return;

    const instandhaltung = corporations.find(c => c.name === 'Instandhaltung');
    let defaultExternalInspectorId = instandhaltung ? instandhaltung.id : '--none--';
    
    form.reset({
      internalId: system?.internalId ?? 'ANL-',
      name: system?.name ?? '',
      type: system?.type ?? '',
      location: system?.location ?? '',
      manufacturer: system?.manufacturer ?? '',
      operator: system?.operator ?? 'Ellerhold',
      manufacturerId: system?.manufacturerId ?? '',
      constructionYear: system?.constructionYear ?? undefined,
      commissioningDate: system?.commissioningDate ? new Date(system.commissioningDate) : null,
      lastInspectionDate: system?.lastInspectionDate ? new Date(system.lastInspectionDate) : new Date(),
      lastInspectionResult: system?.lastInspectionResult ?? '',
      inspectionInterval: system?.inspectionInterval ?? 'Annually',
      inspectionType: system?.inspectionType ?? undefined,
      inspectionMethod: system?.inspectionMethod ?? '--none--',
      inspectionDocumentUrl: system?.inspectionDocumentUrl ?? '',
      systemDocuments: system?.systemDocuments ?? [],
      responsibleId: system?.responsibleId ?? '',
      inspectorId: system?.inspectorId ?? '--none--',
      notes: system?.notes ?? '',
      imageUrl: system?.imageUrl ?? '',
      pressureVesselInspections: {
        external: { 
          lastDate: system?.pressureVesselInspections?.external?.lastDate ? new Date(system.pressureVesselInspections.external.lastDate) : null,
          interval: system?.pressureVesselInspections?.external?.interval || '2-annually',
          inspectorId: system?.pressureVesselInspections?.external?.inspectorId ?? defaultExternalInspectorId,
        },
        internal: { 
          lastDate: system?.pressureVesselInspections?.internal?.lastDate ? new Date(system.pressureVesselInspections.internal.lastDate) : null,
          interval: system?.pressureVesselInspections?.internal?.interval || '5-annually',
        },
        strength: { 
          lastDate: system?.pressureVesselInspections?.strength?.lastDate ? new Date(system.pressureVesselInspections.strength.lastDate) : null,
          interval: system?.pressureVesselInspections?.strength?.interval || '10-annually',
        },
      },
      manualNextInspectionDate: system?.manualNextInspectionDate ? new Date(system.manualNextInspectionDate) : null,
    });
  }, [system, form, loading, corporations]);


  const onSubmit = async (values: PlantSystemFormData) => {
    const action = isEditMode ? updateSystemAction.bind(null, system!.id) : createSystemAction;
    
    const submissionValues = {
      ...values,
      inspectorId: values.inspectorId === '--none--' ? undefined : values.inspectorId,
      inspectionMethod: values.inspectionMethod === '--none--' ? undefined : values.inspectionMethod,
      pressureVesselInspections: {
          ...values.pressureVesselInspections,
          external: {
              ...values.pressureVesselInspections?.external,
              inspectorId: values.pressureVesselInspections?.external?.inspectorId === '--none--' ? undefined : values.pressureVesselInspections?.external?.inspectorId,
          }
      }
    }

    const result = await action(submissionValues);

    if (result.success) {
      toast({
        title: isEditMode ? 'Anlage aktualisiert' : 'Anlage erstellt',
        description: `Die Anlage "${values.name}" wurde gespeichert.`,
      });
      onSuccess?.();
      onOpenChange(false);
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.genericError,
      });
    }
  };
  
  const systemType = form.watch('type');
  
  if (loading) {
    return (
        <div className="flex h-full w-full items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  const serviceProviders = corporations.filter(c => c.type !== 'Kunde');

  return (
    <>
    <div className="flex-1 overflow-y-auto -mx-6 px-6">
      <Form {...form}>
        <form id="system-form-id" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Tabs defaultValue="general">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="general">Allgemein</TabsTrigger>
                <TabsTrigger value="inspection">Prüfung</TabsTrigger>
              </TabsList>
              <TabsContent value="general" className="space-y-4 mt-4">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Anlagenname *</FormLabel>
                        <FormControl><Input placeholder="z.B. Druckmaschine Heidelberg" {...field} value={field.value ?? ''} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="internalId" render={({ field }) => (
                        <FormItem><FormLabel>Interne ID *</FormLabel><FormControl><Input placeholder="z.B. ANL-001" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="type" render={({ field }) => (
                        <FormItem><FormLabel>Anlagentyp *</FormLabel><FormControl><Input placeholder="z.B. Druckmaschine, Druckbehälter" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="location" render={({ field }) => (
                        <FormItem><FormLabel>Standort *</FormLabel><FormControl><Input placeholder="z.B. Halle 1" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="operator" render={({ field }) => (
                        <FormItem><FormLabel>Betreiber *</FormLabel><FormControl><Input placeholder="z.B. Ellerhold" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="manufacturer" render={({ field }) => (
                        <FormItem><FormLabel>Hersteller *</FormLabel><FormControl><Input placeholder="z.B. Heidelberg" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="manufacturerId" render={({ field }) => (
                        <FormItem><FormLabel>Hersteller-ID</FormLabel><FormControl><Input placeholder="z.B. HD-58-1" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="constructionYear" render={({ field }) => (
                        <FormItem><FormLabel>Baujahr</FormLabel><FormControl><Input type="number" placeholder="z.B. 2015" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="commissioningDate" render={({ field }) => (
                        <FormItem className="flex flex-col pt-2"><FormLabel>Inbetriebnahme</FormLabel>
                            <DatePicker value={field.value} onChange={field.onChange} />
                        <FormMessage /></FormItem>
                    )} />
                 </div>
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem><FormLabel>{i18n.notes}</FormLabel><FormControl><Textarea placeholder="Zusätzliche Informationen..." {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="imageUrl" render={({ field }) => (
                    <FormItem><FormLabel>Bild</FormLabel><FormControl><ImageDropzone currentImageUrl={field.value} onImageChange={(url) => form.setValue('imageUrl', url, { shouldValidate: true })} /></FormControl><FormMessage /></FormItem>
                )} />
                  <FormField
                    control={form.control}
                    name="systemDocuments"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Anlagendokumente</FormLabel>
                        <FormControl>
                          <MultiPdfDropzone
                            onDocumentsChange={field.onChange}
                            initialDocuments={field.value}
                          />
                        </FormControl>
                        <FormDescription>
                          Laden Sie zugehörige Anlagendokumente hoch (PDF, max. 5MB pro Datei).
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </TabsContent>
              <TabsContent value="inspection" className="space-y-4 mt-4">
                 {systemType === 'Druckbehälter' ? (
                    <>
                       <div className="space-y-2">
                            <h4 className="font-semibold">Prüftermine für Druckbehälter</h4>
                            <div className="border p-4 rounded-lg space-y-4">
                                <h5 className="font-medium">Äußere Prüfung</h5>
                                <div className="grid grid-cols-2 gap-4 items-end">
                                    <FormField control={form.control} name="pressureVesselInspections.external.lastDate" render={({ field }) => (
                                        <FormItem><FormLabel>Letzte Prüfung</FormLabel><DatePicker value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="pressureVesselInspections.external.interval" render={({ field }) => (
                                        <FormItem><FormLabel>Intervall</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{GAUGE_FREQUENCIES.map(f=><SelectItem key={f} value={f}>{i18n[f.toLowerCase().replace('-', '') as keyof typeof i18n] || f}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                                    )} />
                                </div>
                                <FormField control={form.control} name="pressureVesselInspections.external.inspectorId" render={({ field }) => (
                                  <FormItem><FormLabel>Prüfer</FormLabel><Select onValueChange={(value) => field.onChange(value === '--none--' ? undefined : value)} value={field.value || '--none--'}><FormControl><SelectTrigger><SelectValue placeholder="Dienstleister auswählen" /></SelectTrigger></FormControl><SelectContent><SelectItem value="--none--">Kein</SelectItem>{serviceProviders.map(c=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="border p-4 rounded-lg space-y-4">
                                <h5 className="font-medium">Innere Prüfung</h5>
                                <div className="grid grid-cols-2 gap-4 items-end">
                                    <FormField control={form.control} name="pressureVesselInspections.internal.lastDate" render={({ field }) => (
                                        <FormItem><FormLabel>Letzte Prüfung</FormLabel><DatePicker value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="pressureVesselInspections.internal.interval" render={({ field }) => (
                                        <FormItem><FormLabel>Intervall</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{GAUGE_FREQUENCIES.map(f=><SelectItem key={f} value={f}>{i18n[f.toLowerCase().replace('-', '') as keyof typeof i18n] || f}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                                    )} />
                                </div>
                            </div>
                            <div className="border p-4 rounded-lg space-y-4">
                                <h5 className="font-medium">Festigkeitsprüfung</h5>
                                <div className="grid grid-cols-2 gap-4 items-end">
                                    <FormField control={form.control} name="pressureVesselInspections.strength.lastDate" render={({ field }) => (
                                        <FormItem><FormLabel>Letzte Prüfung</FormLabel><DatePicker value={field.value} onChange={field.onChange} /><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="pressureVesselInspections.strength.interval" render={({ field }) => (
                                        <FormItem><FormLabel>Intervall</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{GAUGE_FREQUENCIES.map(f=><SelectItem key={f} value={f}>{i18n[f.toLowerCase().replace('-', '') as keyof typeof i18n] || f}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                                    )} />
                                </div>
                            </div>
                       </div>
                       <Separator />
                    </>
                 ) : (
                    <>
                        <FormField
                            control={form.control}
                            name="inspectionInterval"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Prüfintervall *</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={i18n.selectFrequency} />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {GAUGE_FREQUENCIES.map(freq => (
                                                <SelectItem key={freq} value={freq}>{i18n[freq.toLowerCase().replace('-', '') as keyof typeof i18n] || freq}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4 items-end">
                          <FormField control={form.control} name="lastInspectionDate" render={({ field }) => (
                              <FormItem className="flex flex-col pt-2"><FormLabel>Letzte Prüfung *</FormLabel>
                              <DatePicker value={field.value} onChange={field.onChange} />
                              <FormMessage /></FormItem>
                          )} />
                           <FormField control={form.control} name="lastInspectionResult" render={({ field }) => (
                              <FormItem><FormLabel>Ergebnis der letzten Prüfung</FormLabel><FormControl><Input placeholder="z.B. Bestanden, i.O." {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>
                        <FormField control={form.control} name="manualNextInspectionDate" render={({ field }) => (
                            <FormItem className="flex flex-col pt-2"><FormLabel>Manuell gesetztes Prüfdatum</FormLabel>
                                <DatePicker value={field.value} onChange={field.onChange} />
                            <FormDescription className="text-xs">Überschreibt das automatisch berechnete Datum. Leer lassen für Automatik.</FormDescription>
                            <FormMessage /></FormItem>
                        )} />
                    </>
                 )}
                 <FormField
                    control={form.control}
                    name="inspectionType"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Prüftyp *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Prüftyp auswählen" /></SelectTrigger></FormControl>
                            <SelectContent>
                                <SelectItem value="FF">durch Fachfirma zu prüfen (FF)</SelectItem>
                                <SelectItem value="ZÜS">Zuständige Überwachungsstelle (ZÜS)</SelectItem>
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                    />
                 <FormField
                    control={form.control}
                    name="responsibleId"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{i18n.responsiblePerson} *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder={i18n.selectPerson} />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {people.map(person => (
                            <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                 />
                  <FormField
                    control={form.control}
                    name="inspectorId"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Prüfer (Dienstleister)</FormLabel>
                        <Select onValueChange={(value) => field.onChange(value === '--none--' ? undefined : value)} value={field.value || '--none--'}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder="Dienstleister auswählen" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="--none--">Kein</SelectItem>
                            {serviceProviders.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                 />
                   <FormField
                    control={form.control}
                    name="inspectionMethod"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Prüfart</FormLabel>
                        <Select onValueChange={(value) => field.onChange(value === '--none--' ? undefined : value)} value={field.value || '--none--'}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Prüfart auswählen" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                             <SelectItem value="--none--">Keine</SelectItem>
                            {inspectionMethods.map(method => (
                                <SelectItem key={method.id} value={method.name}>{method.name}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                     <FormField
                        control={form.control}
                        name="inspectionDocumentUrl"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Aktuelles Prüfdokument</FormLabel>
                                <FormControl>
                                    <PdfDropzone
                                        onFileChange={field.onChange}
                                        initialFileUrl={field.value}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
              </TabsContent>
          </Tabs>
        </form>
      </Form>
    </div>
    <SheetFooter className="mt-auto">
      <SheetClose asChild><Button type="button" variant="outline">{i18n.cancel}</Button></SheetClose>
      <Button type="submit" form="system-form-id" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isEditMode ? i18n.saveChanges : 'Anlage erstellen'}
      </Button>
    </SheetFooter>
    </>
  );
}

export function SystemForm({ system, open, onOpenChange, onSuccess }: SystemFormProps) {
    const { i18n } = useI18n();
    const isEditMode = !!system;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-2xl flex flex-col">
                <SheetHeader>
                    <SheetTitle>{isEditMode ? 'Anlage bearbeiten' : 'Neue Anlage anlegen'}</SheetTitle>
                    <SheetDescription>
                        {isEditMode ? 'Ändern Sie die Details der Anlage.' : 'Füllen Sie die Details für die neue Anlage aus.'}
                    </SheetDescription>
                </SheetHeader>
                <SystemFormBody key={system?.id || 'new'} system={system} onSuccess={onSuccess} onOpenChange={onOpenChange} />
            </SheetContent>
        </Sheet>
    )
}

    

    
