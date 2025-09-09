
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, add } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, PlusCircle, Info } from 'lucide-react';
import React, { useEffect, useState, useCallback } from 'react';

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { Gauge, Corporation, FrequencyOption, Person } from '@/lib/types';
import { GAUGE_TYPES, GAUGE_FREQUENCIES, CALIBRATION_TYPES, FREQUENCY_OPTIONS } from '@/lib/types';
import { createGaugeAction, updateGaugeAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { ImageDropzone } from './image-dropzone';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { getAllCorporations, getAllPeople } from '@/lib/data';
import { ServiceProviderForm } from './service-provider-form';
import { Textarea } from './ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useI18n } from '@/hooks/use-i18n';
import { Switch } from './ui/switch';

const gaugeFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  serialNumber: z.string().min(1, 'Serial number is required.'),
  itemNumber: z.string().min(1, 'Item number is required.'),
  supplier: z.string().min(1, 'Supplier is required.'),
  type: z.enum(GAUGE_TYPES, { required_error: 'Please select a gauge type.' }),
  location: z.string().min(1, 'Location is required.'),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
  calibrationFrequency: z.enum(GAUGE_FREQUENCIES, { required_error: 'Please select a frequency.' }),
  lastCalibrationDate: z.date({ required_error: 'Last calibration date is required.' }),
  imageUrl: z.string().optional(),
  calibrationType: z.enum(CALIBRATION_TYPES, { required_error: 'Please select a calibration type.' }),
  calibratingCorporationId: z.string().optional(),
  calibrationMethod: z.string().optional(),
  approvedMeasurements: z.string().optional(),
  hasServiceContract: z.boolean().optional(),
  serviceContractId: z.string().optional(),
  serviceContractCost: z.coerce.number().optional(),
  serviceContractNotes: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.calibrationType === 'External' && !data.calibratingCorporationId) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'A calibrating service provider is required for external calibrations.',
            path: ['calibratingCorporationId'],
        });
    }
     if (data.calibrationType === 'Internal') {
        data.calibratingCorporationId = undefined;
    }
    if (data.calibrationType === 'External') {
        data.calibrationMethod = undefined;
    }
     if (data.hasServiceContract) {
        if (!data.serviceContractId) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Contract ID is required when a service contract is enabled.',
                path: ['serviceContractId'],
            });
        }
        if (data.serviceContractCost === undefined || data.serviceContractCost === null) {
             ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Contract Cost is required when a service contract is enabled.',
                path: ['serviceContractCost'],
            });
        }
    }
});


type GaugeFormValues = z.infer<typeof gaugeFormSchema>;

interface GaugeFormProps {
  gauge?: Gauge;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function GaugeForm({ gauge, open, onOpenChange, onSuccess }: GaugeFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const isEditMode = !!gauge;
  const [serviceProviders, setServiceProviders] = useState<Corporation[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [isCorpFormOpen, setIsCorpFormOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [tempDate, setTempDate] = useState<Date | undefined>(new Date());

  const fetchInitialData = useCallback(async () => {
    const [corpData, peopleData] = await Promise.all([
      getAllCorporations(),
      getAllPeople()
    ]);
    setServiceProviders(corpData);
    setPeople(peopleData);
  }, []);

  useEffect(() => {
    if (open) {
      fetchInitialData();
    }
  }, [open, fetchInitialData]);

  const form = useForm<GaugeFormValues>({
    resolver: zodResolver(gaugeFormSchema),
    defaultValues: {},
  });
  
  useEffect(() => {
      if (open) {
          const initialValues = {
            name: gauge?.name ?? '',
            serialNumber: gauge?.serialNumber ?? '',
            itemNumber: gauge?.itemNumber ?? '',
            supplier: gauge?.supplier ?? '',
            type: gauge?.type ?? undefined,
            location: gauge?.location ?? '',
            responsibleId: gauge?.responsible.id ?? '',
            calibrationFrequency: gauge?.calibrationFrequency ?? 'Annually',
            lastCalibrationDate: gauge ? new Date(gauge.lastCalibrationDate) : new Date(),
            imageUrl: gauge?.imageUrl ?? '',
            calibrationType: gauge?.calibrationType ?? 'Internal',
            calibratingCorporationId: gauge?.calibratingCorporation?.id ?? undefined,
            calibrationMethod: gauge?.calibrationMethod ?? '',
            approvedMeasurements: gauge?.approvedMeasurements ?? '',
            hasServiceContract: gauge?.hasServiceContract ?? false,
            serviceContractId: gauge?.serviceContractId ?? '',
            serviceContractCost: gauge?.serviceContractCost ?? undefined,
            serviceContractNotes: gauge?.serviceContractNotes ?? '',
          };
          form.reset(initialValues);
          setTempDate(initialValues.lastCalibrationDate);
      }
  }, [gauge, open, form]);

  const calibrationType = form.watch('calibrationType');
  const lastCalibrationDate = form.watch('lastCalibrationDate');
  const calibrationFrequency = form.watch('calibrationFrequency');
  const hasServiceContract = form.watch('hasServiceContract');

  const nextCalibrationDate = React.useMemo(() => {
    if (lastCalibrationDate && calibrationFrequency) {
      const frequencyInDays = FREQUENCY_OPTIONS[calibrationFrequency as FrequencyOption];
      return add(lastCalibrationDate, { days: frequencyInDays });
    }
    return null;
  }, [lastCalibrationDate, calibrationFrequency]);
  
  const handleCorporationFormOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      // Refetch corporations when the dialog is closed
      fetchInitialData();
    }
    setIsCorpFormOpen(isOpen);
  };

  const onSubmit = async (values: GaugeFormValues) => {
    const action = isEditMode && gauge ? updateGaugeAction.bind(null, gauge.id) : createGaugeAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? i18n.gaugeUpdated : i18n.gaugeCreated,
        description: i18n.gaugeSaved.replace('{gaugeName}', values.name),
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

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? i18n.editGauge : i18n.addNewGauge}</DialogTitle>
          <DialogDescription>
            {isEditMode ? i18n.makeChangesToGauge : i18n.fillInDetails}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="general">{i18n.general}</TabsTrigger>
                    <TabsTrigger value="calibration">{i18n.calibration}</TabsTrigger>
                     <TabsTrigger value="service">Service</TabsTrigger>
                    <TabsTrigger value="criteria">{i18n.criteria}</TabsTrigger>
                </TabsList>
                <div className="py-6">
                    <TabsContent value="general" className="space-y-6">
                        <FormField
                            control={form.control}
                            name="imageUrl"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.gaugeImage}</FormLabel>
                                <FormControl>
                                    <ImageDropzone 
                                        currentImageUrl={field.value}
                                        onImageChange={field.onChange}
                                    />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.gaugeName}</FormLabel>
                                <FormControl>
                                    <Input placeholder={i18n.gaugeNamePlaceholder} {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                            <FormField
                            control={form.control}
                            name="serialNumber"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.serialNumber}</FormLabel>
                                <FormControl>
                                    <Input placeholder={i18n.serialNumberPlaceholder} {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="itemNumber"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.itemNumber}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={i18n.itemNumberPlaceholder} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name="supplier"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.supplier}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={i18n.supplierPlaceholder} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.type}</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={i18n.selectGaugeType} />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        {GAUGE_TYPES.map(type => (
                                            <SelectItem key={type} value={type}>{i18n[(type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type}</SelectItem>
                                        ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="location"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.location}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={i18n.locationPlaceholder} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="responsibleId"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.responsiblePerson}</FormLabel>
                                 <Select onValueChange={field.onChange} value={field.value} name={field.name}>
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
                    </TabsContent>
                    
                    <TabsContent value="calibration" className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="calibrationFrequency"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.calibrationFrequency}</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={i18n.selectFrequency} />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {GAUGE_FREQUENCIES.map(freq => (
                                                <SelectItem key={freq} value={freq}>{freq}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name="lastCalibrationDate"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                    <FormLabel>{i18n.lastCalibrationDate}</FormLabel>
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
                        </div>
                        
                        {nextCalibrationDate && (
                            <Alert>
                                <Info className="h-4 w-4" />
                                <AlertDescription>
                                    {i18n.basedOnYourSelections} {i18n.nextCalibrationDueOn} <span className="font-semibold">{format(nextCalibrationDate, 'PPP', { locale })}</span>.
                                </AlertDescription>
                            </Alert>
                        )}
                        
                        <FormField
                            control={form.control}
                            name="calibrationType"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                <FormLabel>{i18n.calibrationType}</FormLabel>
                                <FormControl>
                                    <RadioGroup
                                    onValueChange={(value) => {
                                        field.onChange(value);
                                        if (value === 'Internal') {
                                            form.setValue('calibratingCorporationId', undefined);
                                        } else {
                                            form.setValue('calibrationMethod', '');
                                        }
                                    }}
                                    value={field.value}
                                    className="flex items-center space-x-4"
                                    >
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl>
                                        <RadioGroupItem value="Internal" />
                                        </FormControl>
                                        <FormLabel className="font-normal">{i18n.internal}</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl>
                                        <RadioGroupItem value="External" />
                                        </FormControl>
                                        <FormLabel className="font-normal">{i18n.external}</FormLabel>
                                    </FormItem>
                                    </RadioGroup>
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />

                            {calibrationType === 'Internal' && (
                                <FormField
                                control={form.control}
                                name="calibrationMethod"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.standardCalibrationMethod}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={i18n.methodPlaceholder} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            )}
                            {calibrationType === 'External' && (
                                <FormField
                                control={form.control}
                                name="calibratingCorporationId"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{i18n.calibrationServiceProvider}</FormLabel>
                                    <div className="flex items-center gap-2">
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={i18n.selectServiceProvider} />
                                            </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {serviceProviders.map(corp => (
                                                    <SelectItem key={corp.id} value={corp.id}>{corp.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Button type="button" variant="outline" size="icon" onClick={() => setIsCorpFormOpen(true)}>
                                            <PlusCircle className="h-4 w-4" />
                                            <span className="sr-only">{i18n.addNewServiceProvider}</span>
                                        </Button>
                                    </div>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            )}
                    </TabsContent>
                     <TabsContent value="service" className="space-y-6">
                        <FormField
                            control={form.control}
                            name="hasServiceContract"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                    <FormLabel className="text-base">Enable Service Contract</FormLabel>
                                    <FormDescription>
                                        Track service contract details for this gauge.
                                    </FormDescription>
                                </div>
                                <FormControl>
                                    <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                                </FormItem>
                            )}
                        />
                         {hasServiceContract && (
                            <div className="space-y-4 rounded-md border p-4">
                                 <FormField
                                    control={form.control}
                                    name="serviceContractId"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Contract ID</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., SC-2024-001" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="serviceContractCost"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Contract Cost ($)</FormLabel>
                                        <FormControl>
                                            <Input type="number" placeholder="e.g., 250.00" {...field} value={field.value ?? ''}/>
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="serviceContractNotes"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Contract Notes</FormLabel>
                                        <FormControl>
                                             <Textarea
                                                placeholder="e.g., Annual contract covers all standard calibrations and minor adjustments."
                                                className="resize-none"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                         )}

                    </TabsContent>
                     <TabsContent value="criteria" className="space-y-6">
                        <FormField
                            control={form.control}
                            name="approvedMeasurements"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.approvedMeasurements}</FormLabel>
                                <FormControl>
                                    <Textarea
                                        placeholder={i18n.approvedMeasurementsPlaceholder}
                                        className="resize-none"
                                        rows={5}
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </TabsContent>
                </div>
            </Tabs>
            

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {i18n.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? i18n.saveChanges : i18n.create}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>

    <ServiceProviderForm 
        open={isCorpFormOpen}
        onOpenChange={handleCorporationFormOpenChange}
    />
    </>
  );
}
