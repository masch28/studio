
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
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
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { addCalibrationRecordAction, updateCalibrationRecordAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import type { Gauge, CalibrationRecord } from '@/lib/types';
import { PdfDropzone } from './pdf-dropzone';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { RECORD_TYPES } from '@/lib/types';

const baseSchema = z.object({
  recordType: z.enum(RECORD_TYPES, { required_error: 'Please select a record type.' }),
  date: z.date({ required_error: 'Calibration date is required.' }),
  technician: z.string().min(1, 'Technician name is required.'),
  notes: z.string().optional(),
});

const internalSchema = baseSchema.extend({
    type: z.literal('Internal'),
    asFound: z.coerce.number().optional().nullable(),
    asLeft: z.coerce.number().optional().nullable(),
    isOOT: z.boolean().default(false),
    calibrationMethod: z.string().optional(),
    certificateUrl: z.string().optional().nullable(),
});

const externalSchema = baseSchema.extend({
    type: z.literal('External'),
    certificateUrl: z.string().optional().nullable(),
    asFound: z.coerce.number().optional().nullable(),
    asLeft: z.coerce.number().optional().nullable(),
    isOOT: z.boolean().optional().nullable(),
});

const calibrationRecordSchema = z.discriminatedUnion("type", [internalSchema, externalSchema])
  .superRefine((data, ctx) => {
    if (data.recordType === 'Calibration' && data.type === 'Internal') {
      if (data.asFound === undefined || data.asFound === null) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['asFound'], message: 'As Found is required for calibrations.' });
      }
      if (data.asLeft === undefined || data.asLeft === null) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['asLeft'], message: 'As Left is required for calibrations.' });
      }
    }
    if (data.recordType === 'Calibration' && data.type === 'External' && !data.certificateUrl) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['certificateUrl'], message: 'Certificate is required for external calibrations.' });
    }
  });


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
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [tempDate, setTempDate] = useState<Date | undefined>(new Date());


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
      recordType: 'Calibration',
      date: new Date(),
      technician: gauge.calibratingCorporation?.name || '',
      notes: '',
      certificateUrl: '',
    } : {
      type: 'Internal',
      recordType: 'Calibration',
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
      const defaultValues = isEditMode && record ? {
        ...record,
        date: new Date(record.date),
        asFound: record.asFound ?? undefined,
        asLeft: record.asLeft ?? undefined,
        isOOT: record.isOOT ?? false,
      } : (calibrationType === 'External' ? {
        type: 'External',
        recordType: 'Calibration',
        date: new Date(),
        technician: gauge.serviceProvider?.name || gauge.calibratingCorporation?.name || '',
        notes: '',
        certificateUrl: '',
      } : {
        type: 'Internal',
        recordType: 'Calibration',
        date: new Date(),
        technician: '',
        notes: '',
        asFound: undefined,
        asLeft: undefined,
        isOOT: false,
        calibrationMethod: gauge.calibrationMethod || '',
      });
      form.reset(defaultValues as any);
      setTempDate(isEditMode && record ? new Date(record.date) : new Date());
    }
  }, [open, isEditMode, record, form, gauge, calibrationType]);

  const recordType = form.watch('recordType');
  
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
        description: isReturnFromServiceFlow ? `${gauge.name} has been returned to service.` : i18n.calibrationRecordSaved,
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
    if(isReturnFromServiceFlow) return `Return ${gauge.name} from Service`;
    return isEditMode ? 'Ereignis bearbeiten' : 'Neues Ereignis hinzufügen';
  }
  
  const getDialogDescription = () => {
    if(isReturnFromServiceFlow) return `Add the new calibration record to return the gauge to an active status.`;
    return isEditMode ? i18n.updateCalibrationEvent : `Protokollieren Sie eine neue Kalibrierung oder Sonderprüfung für dieses Prüfmittel.`;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{getDialogTitle()}</DialogTitle>
          <DialogDescription>
             {getDialogDescription()}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 px-1">
            {!isEditMode && (
                <FormField
                control={form.control}
                name="recordType"
                render={({ field }) => (
                    <FormItem className="space-y-3">
                    <FormLabel>Ereignistyp</FormLabel>
                    <FormControl>
                        <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex items-center space-x-4"
                        >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="Calibration" />
                            </FormControl>
                            <FormLabel className="font-normal">Kalibrierung</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                            <RadioGroupItem value="Special Test" />
                            </FormControl>
                            <FormLabel className="font-normal">Sonderprüfung</FormLabel>
                        </FormItem>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            )}
            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                        <FormItem className="flex flex-col justify-end">
                        <FormLabel>Datum</FormLabel>
                        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={'outline'}
                                className={cn(
                                    'w-full pl-3 text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                )}
                                >
                                {field.value ? format(field.value, 'PPP', { locale }) : <span>{i18n.pickADate}</span>}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={tempDate}
                                onSelect={setTempDate}
                                disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                                initialFocus
                                locale={locale}
                            />
                            <div className="p-2 border-t flex justify-end">
                                <Button size="sm" onClick={() => {
                                    if(tempDate) field.onChange(tempDate);
                                    setIsCalendarOpen(false);
                                }}>OK</Button>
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
                        <FormLabel>{calibrationType === 'External' ? i18n.corporation : i18n.technician}</FormLabel>
                        <FormControl>
                            <Input placeholder={calibrationType === 'External' ? "e.g., Precision Metrology" : "e.g., Jane Doe"} {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
            </div>
            
            {form.watch('type') === 'Internal' && (
              <>
                {recordType === 'Calibration' && (
                    <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="asFound"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.asFound}</FormLabel>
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
                                <FormLabel>{i18n.asLeft}</FormLabel>
                                <FormControl>
                                <Input type="number" step="any" placeholder={i18n.asLeftPlaceholder} {...field} value={field.value ?? ''} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                    </div>
                )}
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
                 {recordType === 'Calibration' && (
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
                 )}
              </>
            )}

            {form.watch('type') === 'External' && (
                <>
                <FormField
                    control={form.control}
                    name="certificateUrl"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{i18n.calibrationCertificate}</FormLabel>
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
                 {form.watch('certificateUrl') && recordType === 'Calibration' && (
                    <div className="space-y-4">
                       <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="asFound"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.asFound}</FormLabel>
                                <FormControl>
                                    <Input type="number" step="any" placeholder={i18n.asFoundPlaceholder} {...field} value={field.value ?? ''}/>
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
                                <FormLabel>{i18n.asLeft}</FormLabel>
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
                    </div>
                )}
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
                        placeholder={i18n.notesPlaceholder}
                        className="resize-none"
                        {...field}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {i18n.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                 {isReturnFromServiceFlow ? 'Return to Service' : isEditMode ? i18n.saveChanges : i18n.addRecord}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    
