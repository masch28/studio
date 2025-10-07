
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, parse } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
import React, { useEffect, useState, useCallback } from 'react';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetFooter, SheetClose, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { PlantSystem, Person, PlantSystemFormData } from '@/lib/types';
import { createSystemAction, updateSystemAction, getAllPeople } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { ImageDropzone } from './image-dropzone';
import { Textarea } from './ui/textarea';
import { useI18n } from '@/hooks/use-i18n';
import { GAUGE_FREQUENCIES } from '@/lib/types';

const systemFormSchema = z.object({
  internalId: z.string().min(1, 'Interne ID ist erforderlich.'),
  name: z.string().min(1, 'Anlagenname ist erforderlich.'),
  type: z.string().min(1, 'Anlagentyp ist erforderlich.'),
  location: z.string().min(1, 'Standort ist erforderlich.'),
  manufacturer: z.string().min(1, 'Hersteller ist erforderlich.'),
  commissioningDate: z.date({ required_error: 'Inbetriebnahmedatum ist erforderlich.' }),
  lastInspectionDate: z.date({ required_error: 'Letzte Prüfung ist erforderlich.' }),
  inspectionInterval: z.enum(GAUGE_FREQUENCIES, { required_error: 'Prüfintervall ist erforderlich.'}),
  responsibleId: z.string().min(1, 'Verantwortlicher ist erforderlich.'),
  notes: z.string().optional(),
  imageUrl: z.string().optional(),
});

interface SystemFormProps {
  system?: PlantSystem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function SystemForm({ system, open, onOpenChange, onSuccess }: SystemFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const isEditMode = !!system;
  const [people, setPeople] = useState<Person[]>([]);
  
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  const [commissioningDatePickerOpen, setCommissioningDatePickerOpen] = useState(false);
  const [lastInspectionDatePickerOpen, setLastInspectionDatePickerOpen] = useState(false);
  const [selectedCommissioningDate, setSelectedCommissioningDate] = useState<Date | undefined>();
  const [selectedLastInspectionDate, setSelectedLastInspectionDate] = useState<Date | undefined>();
  const [commissioningDateInputValue, setCommissioningDateInputValue] = useState('');
  const [lastInspectionDateInputValue, setLastInspectionDateInputValue] = useState('');

  const form = useForm<PlantSystemFormData>({
    resolver: zodResolver(systemFormSchema),
    defaultValues: {},
  });

  const fetchInitialData = useCallback(async () => {
    const peopleData = await getAllPeople();
    setPeople(peopleData.sort((a, b) => a.name.localeCompare(b.name)));
  }, []);

  useEffect(() => {
    if (open) {
      fetchInitialData();
      const initialCommissioningDate = system ? new Date(system.commissioningDate) : undefined;
      const initialLastInspectionDate = system ? new Date(system.lastInspectionDate) : undefined;
      
      form.reset({
        internalId: system?.internalId ?? '',
        name: system?.name ?? '',
        type: system?.type ?? '',
        location: system?.location ?? '',
        manufacturer: system?.manufacturer ?? '',
        commissioningDate: initialCommissioningDate,
        lastInspectionDate: initialLastInspectionDate,
        inspectionInterval: system?.inspectionInterval ?? 'Annually',
        responsibleId: system?.responsibleId ?? '',
        notes: system?.notes ?? '',
        imageUrl: system?.imageUrl ?? '',
      });
      setSelectedCommissioningDate(initialCommissioningDate);
      setSelectedLastInspectionDate(initialLastInspectionDate);
      setCommissioningDateInputValue(initialCommissioningDate ? format(initialCommissioningDate, dateFormat) : '');
      setLastInspectionDateInputValue(initialLastInspectionDate ? format(initialLastInspectionDate, dateFormat) : '');
    }
  }, [system, open, form, fetchInitialData, dateFormat]);

  const onSubmit = async (values: PlantSystemFormData) => {
    const action = isEditMode ? updateSystemAction.bind(null, system!.id) : createSystemAction;
    const result = await action(values);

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

  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any, setInputState: Function, setPickerDate: Function) => {
      const value = e.target.value.replace(/[^0-9]/g, '');
      let formattedValue = value;
      if (value.length > 2) {
          formattedValue = `${'${value.slice(0,2)}'}.${'${value.slice(2)}'}`;
      }
      if (value.length > 4) {
          formattedValue = `${'${value.slice(0,2)}'}.${'${value.slice(2,4)}'}.${'${value.slice(4,8)}'}`;
      }
      setInputState(formattedValue.slice(0, 10));

      if (value.length === 8) {
          const parsedDate = parse(value, 'ddMMyyyy', new Date());
          if (!isNaN(parsedDate.getTime())) {
              field.onChange(parsedDate);
              setPickerDate(parsedDate);
              setInputState(format(parsedDate, dateFormat));
          }
      }
  };
  
    const handleDateInputBlur = (e: React.FocusEvent<HTMLInputElement>, field: any, setInputState: Function, setPickerDate: Function) => {
    const value = e.target.value;
    if (!value) {
        field.onChange(undefined);
        setPickerDate(undefined);
        return;
    }
    const parsedDate = parse(value, dateFormat, new Date());
    if (!isNaN(parsedDate.getTime())) {
      field.onChange(parsedDate);
      setPickerDate(parsedDate);
      setInputState(format(parsedDate, dateFormat));
    }
  };


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl flex flex-col">
        <SheetHeader>
          <SheetTitle>{isEditMode ? 'Anlage bearbeiten' : 'Neue Anlage anlegen'}</SheetTitle>
          <SheetDescription>
            {isEditMode ? 'Ändern Sie die Details der Anlage.' : 'Füllen Sie die Details für die neue Anlage aus.'}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          <Form {...form}>
            <form id="system-form-id" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Anlagenname *</FormLabel>
                    <FormControl><Input placeholder="z.B. Druckmaschine Heidelberg" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="internalId" render={({ field }) => (
                    <FormItem><FormLabel>Interne ID *</FormLabel><FormControl><Input placeholder="z.B. ANL-001" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="type" render={({ field }) => (
                    <FormItem><FormLabel>Anlagentyp *</FormLabel><FormControl><Input placeholder="z.B. Druckmaschine" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
               <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="location" render={({ field }) => (
                    <FormItem><FormLabel>Standort *</FormLabel><FormControl><Input placeholder="z.B. Halle 1" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="manufacturer" render={({ field }) => (
                    <FormItem><FormLabel>Hersteller *</FormLabel><FormControl><Input placeholder="z.B. Heidelberg" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
               <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="commissioningDate" render={({ field }) => (
                        <FormItem className="flex flex-col"><FormLabel>Inbetriebnahme *</FormLabel>
                        <Popover open={commissioningDatePickerOpen} onOpenChange={setCommissioningDatePickerOpen}>
                            <div className="relative">
                            <FormControl>
                                <Input
                                value={commissioningDateInputValue}
                                onChange={(e) => handleDateInputChange(e, field, setCommissioningDateInputValue, setSelectedCommissioningDate)}
                                onBlur={(e) => handleDateInputBlur(e, field, setCommissioningDateInputValue, setSelectedCommissioningDate)}
                                placeholder={dateFormat}
                                className="bg-input pr-10"
                                />
                            </FormControl>
                            <PopoverTrigger asChild>
                                <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Open calendar">
                                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                </Button>
                            </PopoverTrigger>
                            </div>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={selectedCommissioningDate} onSelect={setSelectedCommissioningDate} disabled={(date) => date > new Date()} initialFocus />
                            <div className="flex justify-end gap-2 p-2 border-t">
                                <Button variant="ghost" size="sm" onClick={() => setCommissioningDatePickerOpen(false)}>{i18n.cancel}</Button>
                                <Button size="sm" onClick={() => {
                                if (selectedCommissioningDate) {
                                    field.onChange(selectedCommissioningDate);
                                    setCommissioningDateInputValue(format(selectedCommissioningDate, dateFormat));
                                }
                                setCommissioningDatePickerOpen(false);
                                }}>{i18n.ok}</Button>
                            </div>
                            </PopoverContent>
                        </Popover>
                        <FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="lastInspectionDate" render={({ field }) => (
                        <FormItem className="flex flex-col"><FormLabel>Letzte Prüfung *</FormLabel>
                          <Popover open={lastInspectionDatePickerOpen} onOpenChange={setLastInspectionDatePickerOpen}>
                            <div className="relative">
                            <FormControl>
                                <Input
                                value={lastInspectionDateInputValue}
                                onChange={(e) => handleDateInputChange(e, field, setLastInspectionDateInputValue, setSelectedLastInspectionDate)}
                                onBlur={(e) => handleDateInputBlur(e, field, setLastInspectionDateInputValue, setSelectedLastInspectionDate)}
                                placeholder={dateFormat}
                                className="bg-input pr-10"
                                />
                            </FormControl>
                            <PopoverTrigger asChild>
                                <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Open calendar">
                                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                </Button>
                            </PopoverTrigger>
                            </div>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={selectedLastInspectionDate} onSelect={setSelectedLastInspectionDate} disabled={(date) => date > new Date()} initialFocus />
                             <div className="flex justify-end gap-2 p-2 border-t">
                                <Button variant="ghost" size="sm" onClick={() => setLastInspectionDatePickerOpen(false)}>{i18n.cancel}</Button>
                                <Button size="sm" onClick={() => {
                                if (selectedLastInspectionDate) {
                                    field.onChange(selectedLastInspectionDate);
                                    setLastInspectionDateInputValue(format(selectedLastInspectionDate, dateFormat));
                                }
                                setLastInspectionDatePickerOpen(false);
                                }}>{i18n.ok}</Button>
                            </div>
                            </PopoverContent>
                        </Popover>
                        <FormMessage /></FormItem>
                    )} />
               </div>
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
                <FormField control={form.control} name="responsibleId" render={({ field }) => (
                    <FormItem><FormLabel>{i18n.responsiblePerson} *</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder={i18n.selectPerson} /></SelectTrigger></FormControl><SelectContent>{people.map(person => (<SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem><FormLabel>{i18n.notes}</FormLabel><FormControl><Textarea placeholder="Zusätzliche Informationen..." {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="imageUrl" render={({ field }) => (
                    <FormItem><FormLabel>Bild</FormLabel><FormControl><ImageDropzone currentImageUrl={field.value} onImageChange={(url) => form.setValue('imageUrl', url, { shouldValidate: true })} /></FormControl><FormMessage /></FormItem>
                )} />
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
      </SheetContent>
    </Sheet>
  );
}

  