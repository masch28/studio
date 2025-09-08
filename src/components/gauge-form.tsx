
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, add } from 'date-fns';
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
import type { Gauge, Corporation, FrequencyOption } from '@/lib/types';
import { GAUGE_TYPES, GAUGE_FREQUENCIES, CALIBRATION_TYPES, FREQUENCY_OPTIONS } from '@/lib/types';
import { createGaugeAction, updateGaugeAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { ImageDropzone } from './image-dropzone';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { getAllCorporations, getResponsiblePeople } from '@/lib/data';
import { CorporationForm } from './corporation-form';
import { Textarea } from './ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

const gaugeFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters.'),
  serialNumber: z.string().min(1, 'Serial number is required.'),
  itemNumber: z.string().min(1, 'Item number is required.'),
  supplier: z.string().min(1, 'Supplier is required.'),
  type: z.enum(GAUGE_TYPES, { required_error: 'Please select a gauge type.' }),
  location: z.string().min(1, 'Location is required.'),
  responsible: z.string().min(1, 'Responsible person is required.'),
  calibrationFrequency: z.enum(GAUGE_FREQUENCIES, { required_error: 'Please select a frequency.' }),
  lastCalibrationDate: z.date({ required_error: 'Last calibration date is required.' }),
  imageUrl: z.string().optional(),
  calibrationType: z.enum(CALIBRATION_TYPES, { required_error: 'Please select a calibration type.' }),
  calibratingCorporation: z.string().optional(),
  calibrationMethod: z.string().optional(),
  approvedMeasurements: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.calibrationType === 'External' && !data.calibratingCorporation) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'A calibrating corporation is required for external calibrations.',
            path: ['calibratingCorporation'],
        });
    }
});


type GaugeFormValues = z.infer<typeof gaugeFormSchema>;

interface GaugeFormProps {
  gauge?: Gauge;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GaugeForm({ gauge, open, onOpenChange }: GaugeFormProps) {
  const { toast } = useToast();
  const isEditMode = !!gauge;
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [responsiblePeople, setResponsiblePeople] = useState<string[]>([]);
  const [isCorpFormOpen, setIsCorpFormOpen] = useState(false);

  const fetchInitialData = useCallback(async () => {
    const [corpData, responsibleData] = await Promise.all([
      getAllCorporations(),
      getResponsiblePeople()
    ]);
    setCorporations(corpData);
    setResponsiblePeople(responsibleData);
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
          form.reset({
            name: gauge?.name ?? '',
            serialNumber: gauge?.serialNumber ?? '',
            itemNumber: gauge?.itemNumber ?? '',
            supplier: gauge?.supplier ?? '',
            type: gauge?.type ?? undefined,
            location: gauge?.location ?? '',
            responsible: gauge?.responsible ?? '',
            calibrationFrequency: gauge?.calibrationFrequency ?? 'Annually',
            lastCalibrationDate: gauge ? new Date(gauge.lastCalibrationDate) : new Date(),
            imageUrl: gauge?.imageUrl ?? '',
            calibrationType: gauge?.calibrationType ?? 'Internal',
            calibratingCorporation: gauge?.calibratingCorporation ?? undefined,
            calibrationMethod: gauge?.calibrationMethod ?? '',
            approvedMeasurements: gauge?.approvedMeasurements ?? '',
          });
      }
  }, [gauge, open, form]);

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
      // Refetch corporations when the dialog is closed
      fetchInitialData();
    }
    setIsCorpFormOpen(isOpen);
  };

  const onSubmit = async (values: GaugeFormValues) => {
    const action = isEditMode ? updateGaugeAction.bind(null, gauge.id) : createGaugeAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? 'Gauge Updated' : 'Gauge Created',
        description: `The gauge "${values.name}" has been saved.`,
      });
      onOpenChange(false);
    } else {
      toast({
        variant: 'destructive',
        title: 'Something went wrong',
        description: result.message || 'There was a problem with your request. Please try again.',
      });
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Gauge' : 'Add New Gauge'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Make changes to the gauge details below.' : 'Fill in the details for the new gauge.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="general">General</TabsTrigger>
                    <TabsTrigger value="calibration">Calibration</TabsTrigger>
                    <TabsTrigger value="criteria">Criteria</TabsTrigger>
                </TabsList>
                <div className="py-6">
                    <TabsContent value="general" className="space-y-6">
                        <FormField
                            control={form.control}
                            name="imageUrl"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Gauge Image</FormLabel>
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
                                <FormLabel>Gauge Name</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g., Digital Caliper 6" {...field} />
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
                                <FormLabel>Serial Number</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g., SN-12345" {...field} />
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
                                    <FormLabel>Item Number</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., MIT-500-196-30" {...field} />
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
                                    <FormLabel>Supplier</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Mitutoyo" {...field} />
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
                                    <FormLabel>Gauge Type</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a gauge type" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        {GAUGE_TYPES.map(type => (
                                            <SelectItem key={type} value={type}>{type}</SelectItem>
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
                                    <FormLabel>Location</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Lab 1, QC Department" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="responsible"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Responsible Person</FormLabel>
                                 <Select onValueChange={field.onChange} value={field.value} name={field.name}>
                                    <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a person" />
                                    </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                    {responsiblePeople.map(person => (
                                        <SelectItem key={person} value={person}>{person}</SelectItem>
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
                                    <FormLabel>Calibration Frequency</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a frequency" />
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
                                    <FormLabel>Last Calibration Date</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                            variant={'outline'}
                                            className={cn(
                                                'w-full pl-3 text-left font-normal',
                                                !field.value && 'text-muted-foreground'
                                            )}
                                            >
                                            {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                            </Button>
                                        </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={field.value}
                                            onSelect={field.onChange}
                                            disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                                            initialFocus
                                        />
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
                                    Based on your selections, the next calibration will be due on <span className="font-semibold">{format(nextCalibrationDate, 'PPP')}</span>.
                                </AlertDescription>
                            </Alert>
                        )}
                        
                        <FormField
                            control={form.control}
                            name="calibrationType"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                <FormLabel>Calibration Type</FormLabel>
                                <FormControl>
                                    <RadioGroup
                                    onValueChange={(value) => {
                                        field.onChange(value);
                                        if (value === 'Internal') {
                                            form.setValue('calibratingCorporation', undefined);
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
                                        <FormLabel className="font-normal">Internal</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl>
                                        <RadioGroupItem value="External" />
                                        </FormControl>
                                        <FormLabel className="font-normal">External</FormLabel>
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
                                    <FormLabel>Standard Calibration Method</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., SOP-CAL-001" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            )}
                            {calibrationType === 'External' && (
                                <FormField
                                control={form.control}
                                name="calibratingCorporation"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Calibrating Corporation</FormLabel>
                                    <div className="flex items-center gap-2">
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a corporation" />
                                            </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {corporations.map(corp => (
                                                    <SelectItem key={corp.id} value={corp.name}>{corp.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Button type="button" variant="outline" size="icon" onClick={() => setIsCorpFormOpen(true)}>
                                            <PlusCircle className="h-4 w-4" />
                                            <span className="sr-only">Add new corporation</span>
                                        </Button>
                                    </div>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            )}
                    </TabsContent>
                     <TabsContent value="criteria" className="space-y-6">
                        <FormField
                            control={form.control}
                            name="approvedMeasurements"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Approved Measurements</FormLabel>
                                <FormControl>
                                    <Textarea
                                        placeholder="Describe the approved measurements, tolerance, or acceptance criteria for this gauge. e.g. ±0.05mm"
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
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? 'Save Changes' : 'Create Gauge'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>

    <CorporationForm 
        open={isCorpFormOpen}
        onOpenChange={handleCorporationFormOpenChange}
    />
    </>
  );
}

    

      
