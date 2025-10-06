'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, parse, isValid } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogBody,
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { addCalibrationRecordAction, updateCalibrationRecordAction, analyzeCertificateAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import type { Gauge, CalibrationRecord } from '@/lib/types';
import { PdfDropzone } from './pdf-dropzone';

const baseSchema = z.object({
  date: z.date({ required_error: 'Calibration date is required.' }),
  technician: z.string().min(1, 'Technician name is required.'),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
});

const internalSchema = baseSchema.extend({
    type: z.literal('Internal'),
    asFound: z.coerce.number({ required_error: 'As Found value is required.' }),
    asLeft: z.coerce.number({ required_error: 'As Left value is required.' }),
    isOOT: z.boolean().default(false),
    calibrationMethod: z.string().optional(),
    certificateUrl: z.string().optional().nullable(),
});

const externalSchema = baseSchema.extend({
    type: z.literal('External'),
    certificateUrl: z.string().min(1, 'Certificate is required for external calibrations.'),
    asFound: z.coerce.number().optional().nullable(),
    asLeft: z.coerce.number().optional().nullable(),
    isOOT: z.boolean().optional().nullable(),
    certificateNumber: z.string().optional(),
});

const calibrationRecordSchema = z.discriminatedUnion("type", [internalSchema, externalSchema]);


type CalibrationRecordFormValues = z.infer<typeof calibrationRecordSchema>;

interface AddCalibrationRecordFormProps {
  gauge: Gauge;
  record?: CalibrationRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  isReturnFromServiceFlow?: boolean;
}

export function AddCalibrationRecordForm({ gauge, record, open, onOpenChange, onSuccess, isReturnFromServiceFlow = false }: AddCalibrationRecordFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const isEditMode = !!record;
  const calibrationType = record?.type ?? gauge.calibrationType;
  const locale = language === 'de' ? de : enUS;
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [dateInputValue, setDateInputValue] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);


  const form = useForm<CalibrationRecordFormValues>({
    resolver: zodResolver(calibrationRecordSchema),
    defaultValues: isEditMode && record ? {
      ...record,
      date: new Date(record.date),
      asFound: record.asFound ?? undefined,
      asLeft: record.asLeft ?? undefined,
      isOOT: record.isOOT ?? false,
    } : (calibrationType === 'External' ? {
      type: 'External',
      date: new Date(),
      technician: gauge.calibratingCorporation?.name || '',
      notes: '',
      certificateUrl: '',
    } : {
      type: 'Internal',
      date: new Date(),
      technician: '',
      notes: '',
      asFound: undefined,
      asLeft: undefined,
      isOOT: false,
      calibrationMethod: gauge.calibrationMethod || '',
    })
  });
  
   useEffect(() => {
    if (open) {
      const initialDate = record?.date ? new Date(record.date) : new Date();
      const defaultValues = isEditMode && record ? {
        ...record,
        date: initialDate,
        asFound: record.asFound ?? undefined,
        asLeft: record.asLeft ?? undefined,
        isOOT: record.isOOT ?? false,
      } : (calibrationType === 'External' ? {
        type: 'External',
        date: initialDate,
        technician: gauge.serviceProvider?.name || gauge.calibratingCorporation?.name || '',
        notes: '',
        certificateUrl: '',
        certificateNumber: '',
      } : {
        type: 'Internal',
        date: initialDate,
        technician: '',
        notes: '',
        asFound: undefined,
        asLeft: undefined,
        isOOT: false,
        calibrationMethod: gauge.calibrationMethod || '',
      });
      form.reset(defaultValues as any);
      setSelectedDate(initialDate);
      setDateInputValue(format(initialDate, dateFormat));
    }
  }, [open, isEditMode, record, form, gauge, calibrationType, dateFormat]);

  const handleAnalyze = async () => {
    const certificateUrl = form.getValues('certificateUrl');
    if (!certificateUrl) {
        toast({
            variant: 'destructive',
            title: "No PDF Uploaded",
            description: "Please upload a calibration certificate before analyzing.",
        });
        return;
    }
    setIsAnalyzing(true);
    try {
        const result = await analyzeCertificateAction(certificateUrl);
        if (result.success && result.data) {
            const data = result.data;
            if (data.technician) form.setValue('technician', data.technician);
            if (data.certificateNumber) form.setValue('certificateNumber', data.certificateNumber);
            
            if (data.calibrationDate) {
              const parsedDate = new Date(data.calibrationDate);
              if(isValid(parsedDate)) {
                  form.setValue('date', parsedDate, { shouldValidate: true });
                  setSelectedDate(parsedDate);
                  setDateInputValue(format(parsedDate, dateFormat));
              }
            }

            toast({
                title: "Analyse erfolgreich",
                description: "Die Formulardaten wurden mit den extrahierten Informationen aktualisiert.",
            });
        } else {
            throw new Error(result.error || "Failed to analyze certificate.");
        }
    } catch (e) {
        const error = e as Error;
        toast({
            variant: 'destructive',
            title: "Analyse fehlgeschlagen",
            description: error.message || "Could not extract data from the PDF.",
        });
    } finally {
        setIsAnalyzing(false);
    }
  }


  const onSubmit = async (values: CalibrationRecordFormValues) => {
    const action = isEditMode && record
        ? updateCalibrationRecordAction.bind(null, gauge.id, record.id)
        : addCalibrationRecordAction.bind(null, gauge.id);
    
    // Ensure nullable fields are handled
    const submissionValues: any = { ...values };
    if (values.type === 'Internal') {
      submissionValues.certificateUrl = values.certificateUrl || null;
    } else {
      submissionValues.asFound = values.asFound || null;
      submissionValues.asLeft = values.asLeft || null;
      submissionValues.isOOT = values.isOOT || null;
    }

    const result = await action(submissionValues, isReturnFromServiceFlow);

    if (result.success) {
      toast({
        title: isEditMode ? i18n.recordUpdated : i18n.recordAdded,
        description: isReturnFromServiceFlow ? i18n.gaugeReturnedToService.replace('{gaugeName}', gauge.name) : i18n.calibrationRecordSaved,
      });
      onSuccess?.();
      onOpenChange(false);
    } else {
       toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || 'There was a problem with your request.',
      });
    }
  };
  
  const getDialogTitle = () => {
    if(isReturnFromServiceFlow) return i18n.returnFromServiceTitle.replace('{gaugeName}', gauge.name);
    return isEditMode ? i18n.editCalibrationRecord : i18n.addCalibrationRecord;
  }
  
  const getDialogDescription = () => {
    if(isReturnFromServiceFlow) return i18n.returnFromServiceCalibrationDesc;
    if (isEditMode) return i18n.updateCalibrationEvent;
    return i18n.logNewCalibrationEvent.replace('{calibrationType}', i18n[calibrationType.toLowerCase() as keyof typeof i18n]);
  }
  
  const notesWatch = form.watch('notes');
  
  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
      const value = e.target.value.replace(/[^0-9]/g, '');
      let formattedValue = value;
      if (value.length > 2) {
          formattedValue = `${value.slice(0,2)}.${value.slice(2)}`;
      }
      if (value.length > 4) {
          formattedValue = `${value.slice(0,2)}.${value.slice(2,4)}.${value.slice(4,8)}`;
      }
      setDateInputValue(formattedValue.slice(0, 10));

      if (value.length === 8) {
          const parsedDate = parse(value, 'ddMMyyyy', new Date());
          if (!isNaN(parsedDate.getTime())) {
              field.onChange(parsedDate);
              setSelectedDate(parsedDate);
              setDateInputValue(format(parsedDate, dateFormat));
          }
      }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{getDialogTitle()}</DialogTitle>
          <DialogDescription>
             {getDialogDescription()}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                 <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                       <FormLabel>{i18n.calibrationDate} *</FormLabel>
                       <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <div className="relative">
                          <FormControl>
                            <Input
                              value={dateInputValue}
                              onChange={(e) => handleDateInputChange(e, field)}
                               onBlur={(e) => {
                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                if (!isNaN(parsedDate.getTime())) {
                                  field.onChange(parsedDate);
                                  setSelectedDate(parsedDate);
                                  setDateInputValue(format(parsedDate, dateFormat));
                                } else if (!e.target.value) {
                                  field.onChange(undefined);
                                  setSelectedDate(undefined);
                                }
                              }}
                              placeholder={dateFormat}
                              className="bg-input pr-10"
                            />
                          </FormControl>
                          <PopoverTrigger asChild>
                             <Button
                              variant="ghost"
                              className="absolute right-0 top-0 h-full px-3"
                              aria-label="Open calendar"
                            >
                              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </PopoverTrigger>
                        </div>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                            disabled={(date) =>
                              date > new Date() || date < new Date('1900-01-01')
                            }
                            initialFocus
                          />
                          <div className="flex justify-end gap-2 p-2 border-t">
                            <Button variant="ghost" size="sm" onClick={() => setDatePickerOpen(false)}>{i18n.cancel}</Button>
                            <Button size="sm" onClick={() => {
                              if (selectedDate) {
                                field.onChange(selectedDate);
                                setDateInputValue(format(selectedDate, dateFormat));
                              }
                              setDatePickerOpen(false);
                            }}>
                              {i18n.ok}
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="technician"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{isReturnFromServiceFlow ? 'Dienstleister' : (calibrationType === 'External' ? i18n.corporation : i18n.technician)} *</FormLabel>
                      <FormControl>
                        <Input placeholder={calibrationType === 'External' ? "z.B. Precision Metrology" : "z.B. Jane Doe"} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {form.watch('type') === 'Internal' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="asFound"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{i18n.asFound} *</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" placeholder={i18n.asFoundPlaceholder} {...field} value={field.value ?? ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="asLeft"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{i18n.asLeft} *</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" placeholder={i18n.asLeftPlaceholder} {...field} value={field.value ?? ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="calibrationMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{i18n.standardCalibrationMethod}</FormLabel>
                        <FormControl>
                          <Input placeholder={i18n.methodPlaceholder} {...field} />
                        </FormControl>
                        <FormDescription>
                          {i18n.calibrationMethodDescription}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="isOOT"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value as boolean}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>{i18n.outOfTolerance}</FormLabel>
                          <FormDescription>
                            {i18n.ootDescription}
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </>
              )}

              {form.watch('type') === 'External' && (
                <>
                  <FormField
                    control={form.control}
                    name="certificateUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{i18n.calibrationCertificate} *</FormLabel>
                        <FormControl>
                          <PdfDropzone
                            onFileChange={field.onChange}
                            initialFileUrl={field.value}
                          />
                        </FormControl>
                        <FormDescription>
                          {i18n.pdfDragAndDrop}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   {form.getValues('certificateUrl') && (
                     <Button type="button" onClick={handleAnalyze} disabled={isAnalyzing} className="w-full">
                       {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                       {i18n.analyzeCertificate}
                     </Button>
                   )}
                   <FormField
                      control={form.control}
                      name="certificateNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Zertifikatsnummer</FormLabel>
                          <FormControl>
                            <Input placeholder="Falls zutreffend" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </>
              )}

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.notes}</FormLabel>
                    <FormControl>
                      <Textarea
                        maxLength={1000}
                        placeholder={i18n.notesPlaceholder}
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <div className="flex justify-end text-xs text-muted-foreground">
                      {notesWatch?.length || 0} / 1000
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {i18n.cancel}
            </Button>
          </DialogClose>
          <Button type="submit" onClick={form.handleSubmit(onSubmit)} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isReturnFromServiceFlow ? i18n.returnToService : isEditMode ? i18n.saveChanges : i18n.addRecord}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
