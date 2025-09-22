
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, add, parse } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, PlusCircle, Info, ClipboardCheck, Ship, AlertTriangle } from 'lucide-react';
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
  DialogFooter,
  DialogClose,
  DialogBody,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { Gauge, Corporation, FrequencyOption, Person, GaugeTypeObject } from '@/lib/types';
import { GAUGE_FREQUENCIES, CALIBRATION_TYPES, FREQUENCY_OPTIONS } from '@/lib/types';
import { createGaugeAction, updateGaugeAction, getAllCorporations, getAllPeople, getAllGaugeTypes } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { ImageDropzone } from './image-dropzone';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { CorporationForm } from './corporation-form';
import { Textarea } from './ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useI18n } from '@/hooks/use-i18n';
import { Switch } from './ui/switch';
import { ScrollArea } from './ui/scroll-area';
import { Label } from './ui/label';

const gaugeFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  serialNumber: z.string().optional(),
  itemNumber: z.string().min(1, 'Item number is required.'),
  supplier: z.string().min(1, 'Supplier is required.'),
  type: z.string({ required_error: 'Please select a gauge type.' }),
  location: z.string().min(1, 'Location is required.'),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
  calibrationFrequency: z.enum(GAUGE_FREQUENCIES, { required_error: 'Please select a frequency.' }),
  lastCalibrationDate: z.date({ required_error: 'Last calibration date is required.' }),
  imageUrl: z.string().optional(),
  calibrationType: z.enum(CALIBRATION_TYPES, { required_error: 'Please select a calibration type.' }),
  calibratingCorporationId: z.string().optional().nullable(),
  calibrationMethod: z.string().optional(),
  approvedMeasurements: z.string().optional(),
  transportRegulations: z.string().optional(),
  preferredCarrierId: z.string().optional().nullable(),
  releaseStatus: z.string().optional(),
  purchaseDate: z.date().optional().nullable(),
  acquisitionCost: z.coerce.number().optional().nullable(),
}).superRefine((data, ctx) => {
    if (data.calibrationType === 'External' && (!data.calibratingCorporationId || data.calibratingCorporationId.trim() === '')) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'A calibrating service provider is required for external calibrations.',
            path: ['calibratingCorporationId'],
        });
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
  const [gaugeTypes, setGaugeTypes] = useState<GaugeTypeObject[]>([]);
  const [isCorpFormOpen, setIsCorpFormOpen] = useState(false);
  const [costDisplayValue, setCostDisplayValue] = useState('');
  
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  const [lastCalPickerOpen, setLastCalPickerOpen] = useState(false);
  const [purchaseDatePickerOpen, setPurchaseDatePickerOpen] = useState(false);
  const [selectedLastCalDate, setSelectedLastCalDate] = useState<Date | undefined>(undefined);
  const [selectedPurchaseDate, setSelectedPurchaseDate] = useState<Date | null | undefined>(undefined);
  const [lastCalDateInputValue, setLastCalDateInputValue] = useState('');
  const [purchaseDateInputValue, setPurchaseDateInputValue] = useState('');

  const fetchInitialData = useCallback(async () => {
    const [corpData, peopleData, gaugeTypeData] = await Promise.all([
      getAllCorporations(),
      getAllPeople(),
      getAllGaugeTypes(),
    ]);
    setServiceProviders(corpData);
    setPeople(peopleData.sort((a, b) => a.name.localeCompare(b.name)));
    setGaugeTypes(gaugeTypeData.sort((a, b) => a.name.localeCompare(b.name)));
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
          const initialLastCalDate = gauge ? new Date(gauge.lastCalibrationDate) : new Date();
          const initialPurchaseDate = gauge?.purchaseDate ? new Date(gauge.purchaseDate) : undefined;
          const initialValues = {
            name: gauge?.name ?? '',
            serialNumber: gauge?.serialNumber ?? '',
            itemNumber: gauge?.itemNumber ?? 'PM-',
            supplier: gauge?.supplier ?? '',
            type: gauge?.type ?? undefined,
            location: gauge?.location ?? '',
            responsibleId: gauge?.responsible?.id ?? '',
            calibrationFrequency: gauge?.calibrationFrequency ?? 'Annually',
            lastCalibrationDate: initialLastCalDate,
            imageUrl: gauge?.imageUrl ?? '',
            calibrationType: gauge?.calibrationType ?? 'Internal',
            calibratingCorporationId: gauge?.calibratingCorporation?.id ?? undefined,
            calibrationMethod: gauge?.calibrationMethod ?? '',
            approvedMeasurements: gauge?.approvedMeasurements ?? '',
            transportRegulations: gauge?.transportRegulations ?? '',
            preferredCarrierId: gauge?.preferredCarrierId ?? undefined,
            releaseStatus: gauge?.releaseStatus ?? '',
            purchaseDate: initialPurchaseDate,
            acquisitionCost: gauge?.acquisitionCost ?? undefined,
          };
          form.reset(initialValues);
          setSelectedLastCalDate(initialLastCalDate);
          setSelectedPurchaseDate(initialPurchaseDate);
          setLastCalDateInputValue(format(initialLastCalDate, dateFormat));
          setPurchaseDateInputValue(initialPurchaseDate ? format(initialPurchaseDate, dateFormat) : '');
          if (initialValues.acquisitionCost) {
            setCostDisplayValue(new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(initialValues.acquisitionCost));
          } else {
            setCostDisplayValue('');
          }
      }
  }, [gauge, open, form, language, dateFormat]);

  const calibrationType = form.watch('calibrationType');
  const lastCalibrationDate = form.watch('lastCalibrationDate');
  const calibrationFrequency = form.watch('calibrationFrequency');

  const nextCalibrationDate = React.useMemo(() => {
    if (lastCalibrationDate && calibrationFrequency) {
      const frequencyInDays = FREQUENCY_OPTIONS[calibrationFrequency as FrequencyOption];
      return add(lastCalibrationDate, { days: frequencyInDays });
    }
    return null;
  }, [lastCalibrationDate, calibrationFrequency]);
  
  const handleCorporationFormOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      fetchInitialData();
    }
    setIsCorpFormOpen(isOpen);
  };

  const onSubmit = async (values: GaugeFormValues) => {
    const formData: any = { ...values };
    
    // Make sure optional nullable fields that are empty strings are set to null
    if (formData.calibratingCorporationId === '') formData.calibratingCorporationId = null;
    if (formData.purchaseDate === '') formData.purchaseDate = null;
    if (formData.acquisitionCost === '' || isNaN(formData.acquisitionCost)) formData.acquisitionCost = null;
    if (formData.preferredCarrierId === '') formData.preferredCarrierId = null;


    const result = isEditMode
      ? await updateGaugeAction(gauge!.id, formData)
      : await createGaugeAction(formData);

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
  
    const parseLocaleNumber = (stringNumber: string) => {
        if (!stringNumber) return NaN;
        const thousandSeparator = (1111.1).toLocaleString(language).substring(1, 2);
        const decimalSeparator = (1.1).toLocaleString(language).substring(1, 2);

        return parseFloat(
        stringNumber
            .replace(new RegExp(`\\${'thousandSeparator'}`, 'g'), '')
            .replace(new RegExp(`\\${'decimalSeparator'}`), '.')
        );
    };

    const handleCostBlur = () => {
        const numericValue = parseLocaleNumber(costDisplayValue);
        if (!isNaN(numericValue)) {
            form.setValue('acquisitionCost', numericValue, { shouldValidate: true });
            setCostDisplayValue(new Intl.NumberFormat(language, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(numericValue));
        } else {
            form.setValue('acquisitionCost', null);
            setCostDisplayValue('');
        }
    };

    const handleCostFocus = () => {
        const numericValue = parseLocaleNumber(costDisplayValue);
        if (!isNaN(numericValue)) {
            setCostDisplayValue(numericValue.toFixed(2).replace('.', language === 'de' ? ',' : '.'));
        }
    }
    
    const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any, setInputState: Function, setPickerDate: Function) => {
        const value = e.target.value.replace(/[^0-9]/g, '');
        let formattedValue = value;
        if (value.length > 2) {
            formattedValue = `$\{value.slice(0,2)}.`+'${value.slice(2)}';
        }
        if (value.length > 4) {
            formattedValue = `$\{value.slice(0,2)}.`+'${value.slice(2,4)}.'+'${value.slice(4,8)}';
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


  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? i18n.editGauge : i18n.addNewGauge}</DialogTitle>
          <DialogDescription>
            {isEditMode ? i18n.makeChangesToGauge : i18n.fillInDetails}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} id="gauge-form-id">
                <div className="h-[70vh] flex flex-col">
                <Tabs defaultValue="general" className="w-full flex-grow flex flex-col">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="general">{i18n.general}</TabsTrigger>
                        <TabsTrigger value="calibration">{i18n.calibration}</TabsTrigger>
                        <TabsTrigger value="criteria">{i18n.criteria}</TabsTrigger>
                    </TabsList>
                    <div className="py-6 flex-grow overflow-hidden">
                        <ScrollArea className="h-full pr-4">
                        <TabsContent value="general" className="space-y-6 mt-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField
                                    control={form.control}
                                    name="imageUrl"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.gaugeImage}</FormLabel>
                                        <FormControl>
                                            <ImageDropzone 
                                                currentImageUrl={field.value}
                                                onImageChange={(url) => form.setValue('imageUrl', url, { shouldValidate: true })}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                    />
                                <div className="space-y-4">
                                    <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.gaugeName} *</FormLabel>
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
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="itemNumber"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.itemNumber} *</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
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
                                        <FormLabel>{i18n.supplier} *</FormLabel>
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
                                        <FormLabel>{i18n.type} *</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={i18n.selectGaugeType} />
                                            </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                            {gaugeTypes.map(type => (
                                                <SelectItem key={type.id} value={type.name}>{i18n[(type.name.replace(/\\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type.name}</SelectItem>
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
                                        <FormLabel>{i18n.location} *</FormLabel>
                                        <FormControl>
                                            <Input placeholder={i18n.locationPlaceholder} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                  control={form.control}
                                  name="purchaseDate"
                                  render={({ field }) => (
                                    <FormItem className="flex flex-col justify-end">
                                      <FormLabel>{i18n.dateOfPurchase}</FormLabel>
                                      <Popover open={purchaseDatePickerOpen} onOpenChange={setPurchaseDatePickerOpen}>
                                        <div className="relative">
                                          <FormControl>
                                            <Input
                                              value={purchaseDateInputValue}
                                              onChange={(e) => handleDateInputChange(e, field, setPurchaseDateInputValue, setSelectedPurchaseDate)}
                                              onBlur={(e) => {
                                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                                if (!isNaN(parsedDate.getTime())) {
                                                    field.onChange(parsedDate);
                                                    setSelectedPurchaseDate(parsedDate);
                                                    setPurchaseDateInputValue(format(parsedDate, dateFormat));
                                                } else if (!e.target.value) {
                                                    field.onChange(null);
                                                    setSelectedPurchaseDate(null);
                                                    setPurchaseDateInputValue('');
                                                }
                                              }}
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
                                          <Calendar mode="single" selected={selectedPurchaseDate || undefined} onSelect={setSelectedPurchaseDate} disabled={(date) => date > new Date()} initialFocus />
                                           <div className="flex justify-end gap-2 p-2 border-t">
                                            <Button variant="ghost" size="sm" onClick={() => setPurchaseDatePickerOpen(false)}>{i18n.cancel}</Button>
                                            <Button size="sm" onClick={() => {
                                              if (selectedPurchaseDate) {
                                                field.onChange(selectedPurchaseDate);
                                                setPurchaseDateInputValue(format(selectedPurchaseDate, dateFormat));
                                              } else {
                                                field.onChange(null);
                                                setPurchaseDateInputValue('');
                                              }
                                              setPurchaseDatePickerOpen(false);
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
                                    name="acquisitionCost"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.acquisitionCost}</FormLabel>
                                        <FormControl>
                                             <div className="relative">
                                                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">€</span>
                                                <Input
                                                    type="text"
                                                    placeholder="z.B. 299,99"
                                                    value={costDisplayValue}
                                                    onChange={(e) => setCostDisplayValue(e.target.value)}
                                                    onBlur={handleCostBlur}
                                                    onFocus={handleCostFocus}
                                                    className="pl-7"
                                                />
                                            </div>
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
                                    <FormLabel>{i18n.responsiblePerson} *</FormLabel>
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
                        
                        <TabsContent value="calibration" className="space-y-6 mt-0">
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="calibrationFrequency"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.calibrationFrequency} *</FormLabel>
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
                                <FormField
                                  control={form.control}
                                  name="lastCalibrationDate"
                                  render={({ field }) => (
                                    <FormItem className="flex flex-col justify-end">
                                      <FormLabel>{i18n.lastCalibrationDate} *</FormLabel>
                                       <Popover open={lastCalPickerOpen} onOpenChange={setLastCalPickerOpen}>
                                        <div className="relative">
                                          <FormControl>
                                            <Input
                                              value={lastCalDateInputValue}
                                              onChange={(e) => handleDateInputChange(e, field, setLastCalDateInputValue, setSelectedLastCalDate)}
                                              onBlur={(e) => {
                                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                                if (!isNaN(parsedDate.getTime())) {
                                                  field.onChange(parsedDate);
                                                  setSelectedLastCalDate(parsedDate);
                                                  setLastCalDateInputValue(format(parsedDate, dateFormat));
                                                } else if (!e.target.value) {
                                                  field.onChange(undefined);
                                                  setSelectedLastCalDate(undefined);
                                                }
                                              }}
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
                                          <Calendar
                                            mode="single"
                                            selected={selectedLastCalDate}
                                            onSelect={setSelectedLastCalDate}
                                            disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                                            initialFocus
                                          />
                                           <div className="flex justify-end gap-2 p-2 border-t">
                                            <Button variant="ghost" size="sm" onClick={() => setLastCalPickerOpen(false)}>{i18n.cancel}</Button>
                                            <Button size="sm" onClick={() => {
                                              if (selectedLastCalDate) {
                                                field.onChange(selectedLastCalDate);
                                                setLastCalDateInputValue(format(selectedLastCalDate, dateFormat));
                                              }
                                              setLastCalPickerOpen(false);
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
                            </div>
                            
                            {nextCalibrationDate && (
                                <Alert>
                                    <Info className="h-4 w-4" />
                                    <AlertDescription>
                                        {i18n.basedOnYourSelections} {i18n.nextCalibrationDueOn} <span className="font-semibold">{format(nextCalibrationDate, 'P', { locale })}</span>.
                                    </AlertDescription>
                                </Alert>
                            )}
                            
                            <FormField
                                control={form.control}
                                name="calibrationType"
                                render={({ field }) => (
                                    <FormItem className="space-y-3">
                                        <FormLabel>{i18n.calibrationType} *</FormLabel>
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
                                                <RadioGroupItem value="Internal" id="type-internal"/>
                                                </FormControl>
                                                <Label htmlFor="type-internal" className="font-normal">{i18n.internal}</Label>
                                            </FormItem>
                                            <FormItem className="flex items-center space-x-2 space-y-0">
                                                <FormControl>
                                                <RadioGroupItem value="External" id="type-external" />
                                                </FormControl>
                                                <Label htmlFor="type-external" className="font-normal">{i18n.external}</Label>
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
                                        <FormLabel>{i18n.calibrationServiceProvider} *</FormLabel>
                                        <div className="flex items-center gap-2">
                                            <Select onValueChange={field.onChange} value={field.value ?? undefined}>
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
                        <TabsContent value="criteria" className="space-y-6 mt-0">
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
                            <FormField
                                control={form.control}
                                name="releaseStatus"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Freigabestatus</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="z.B. Freigegeben, Bedingt freigegeben"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="transportRegulations"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Transportvorschriften</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Geben Sie spezielle Anweisungen für den Transport dieses Prüfmittels an, z.B. 'Nur in Originalverpackung versenden'."
                                            className="resize-none"
                                            rows={3}
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="preferredCarrierId"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>{i18n.preferredCarrier}</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value ?? 'none'}>
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue placeholder={i18n.selectCarrier} />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="none">{i18n.none}</SelectItem>
                                        {serviceProviders
                                            .filter(corp => corp.type === 'Spedition')
                                            .map((corp) => (
                                                <SelectItem key={corp.id} value={corp.id}>{corp.name}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <FormDescription>{i18n.preferredCarrierDescription}</FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                        </TabsContent>
                        </ScrollArea>
                    </div>
                </Tabs>
                </div>
            </form>
            </Form>
        </DialogBody>
        <DialogFooter>
            <DialogClose asChild>
                <Button type="button" variant="outline">
                    {i18n.cancel}
                </Button>
            </DialogClose>
            <Button type="submit" form="gauge-form-id" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? i18n.saveChanges : i18n.create}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <CorporationForm 
        open={isCorpFormOpen}
        onOpenChange={handleCorporationFormOpenChange}
        onSuccess={() => fetchInitialData()}
    />
    </>
  );
}
