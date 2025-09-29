
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { format, parse } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet';
import type { Gauge, ServiceContract, Corporation } from '@/lib/types';
import { addServiceContractAction, updateServiceContractAction, getAllGauges, getAllCorporations } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ScrollArea } from './ui/scroll-area';
import { MultiPdfDropzone } from './multi-pdf-dropzone';


const contractFormSchema = z.object({
  contractId: z.string().min(1, 'Contract ID is required.'),
  serviceProviderId: z.string().min(1, 'Service provider is required.'),
  startDate: z.date({ required_error: 'Start date is required.' }),
  autoRenews: z.boolean().default(false),
  endDate: z.date().optional().nullable(),
  cost: z.coerce.number().min(0, 'Cost must be a positive number.'),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  gaugeIds: z.array(z.string()).min(1, 'At least one gauge must be selected.'),
  documents: z.array(z.object({
    url: z.string(),
    name: z.string(),
    uploadedAt: z.string(),
    uploadedBy: z.string(),
  })).optional(),
}).superRefine((data, ctx) => {
    if (!data.autoRenews && !data.endDate) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['endDate'],
            message: 'An end date is required if the contract does not auto-renew.',
        });
    }
});

type ContractFormValues = z.infer<typeof contractFormSchema>;

interface ContractFormProps {
  contract?: ServiceContract;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ContractForm({ contract, open, onOpenChange, onSuccess }: ContractFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const isEditMode = !!contract;
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [costDisplayValue, setCostDisplayValue] = useState('');
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  const [startDatePickerOpen, setStartDatePickerOpen] = useState(false);
  const [endDatePickerOpen, setEndDatePickerOpen] = useState(false);
  const [selectedStartDate, setSelectedStartDate] = useState<Date | undefined>(undefined);
  const [selectedEndDate, setSelectedEndDate] = useState<Date | null | undefined>(undefined);
  const [startDateInputValue, setStartDateInputValue] = useState('');
  const [endDateInputValue, setEndDateInputValue] = useState('');
  

  const form = useForm<ContractFormValues>({
    resolver: zodResolver(contractFormSchema),
    defaultValues: {
      contractId: '',
      serviceProviderId: '',
      startDate: new Date(),
      endDate: undefined,
      autoRenews: true,
      cost: 0,
      notes: '',
      gaugeIds: [],
      documents: [],
    },
  });

  useEffect(() => {
    if (open) {
      async function fetchData() {
        const [gaugeData, corpData] = await Promise.all([
          getAllGauges(),
          getAllCorporations()
        ]);
        gaugeData.sort((a, b) => a.name.localeCompare(b.name));
        setGauges(gaugeData);
        setCorporations(corpData);
      }
      fetchData();

      const initialValues = {
        contractId: contract?.contractId ?? '',
        serviceProviderId: contract?.serviceProviderId ?? '',
        startDate: contract ? new Date(contract.startDate) : new Date(),
        autoRenews: contract?.autoRenews ?? true,
        endDate: contract?.endDate ? new Date(contract.endDate) : null,
        cost: contract?.cost ?? 0,
        notes: contract?.notes ?? '',
        gaugeIds: contract?.gaugeIds ?? [],
        documents: contract?.documents ?? [],
      };
      form.reset(initialValues);
      setSelectedStartDate(initialValues.startDate);
      setSelectedEndDate(initialValues.endDate);
      setStartDateInputValue(format(initialValues.startDate, dateFormat));
      setEndDateInputValue(initialValues.endDate ? format(initialValues.endDate, dateFormat) : '');
      setCostDisplayValue(new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(initialValues.cost));
    }
  }, [open, contract, form, language, dateFormat]);
  
  const autoRenews = form.watch('autoRenews');
  
  useEffect(() => {
    if (autoRenews) {
        form.setValue('endDate', null);
        form.clearErrors('endDate');
    }
  }, [autoRenews, form]);


  const onSubmit = async (values: ContractFormValues) => {
    const action = isEditMode ? updateServiceContractAction.bind(null, contract!.id) : addServiceContractAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? i18n.contractUpdated : i18n.contractCreated,
        description: i18n.contractSaved,
      });
      onSuccess?.();
    } else {
       toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.genericError,
      });
    }
  };

  const parseLocaleNumber = (stringNumber: string) => {
    const thousandSeparator = (1111.1).toLocaleString(language).substring(1, 2);
    const decimalSeparator = (1.1).toLocaleString(language).substring(1, 2);

    return parseFloat(
      stringNumber
        .replace(new RegExp(`\\${thousandSeparator}`, 'g'), '')
        .replace(new RegExp(`\\${decimalSeparator}`), '.')
    );
  };

  const handleCostBlur = () => {
    const numericValue = parseLocaleNumber(costDisplayValue);
    if (!isNaN(numericValue)) {
      form.setValue('cost', numericValue, { shouldValidate: true });
      setCostDisplayValue(new Intl.NumberFormat(language, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(numericValue));
    } else {
        form.setValue('cost', 0);
        setCostDisplayValue(new Intl.NumberFormat(language, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(0));
    }
  };

  const handleCostFocus = () => {
    const numericValue = parseLocaleNumber(costDisplayValue);
     if (!isNaN(numericValue)) {
        setCostDisplayValue(numericValue.toFixed(2).replace('.', language === 'de' ? ',' : '.'));
    }
  }

  const notesWatch = form.watch('notes');

  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any, setInputState: Function, setPickerDate: Function) => {
      const value = e.target.value.replace(/[^0-9]/g, '');
      let formattedValue = value;
      if (value.length > 2) {
          formattedValue = `${value.slice(0,2)}.${value.slice(2)}`;
      }
      if (value.length > 4) {
          formattedValue = `${value.slice(0,2)}.${value.slice(2,4)}.${value.slice(4,8)}`;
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{isEditMode ? i18n.editContract : i18n.addNewContract}</SheetTitle>
          <SheetDescription>
            {isEditMode ? i18n.editContractDescription : i18n.newContractDescription}
          </SheetDescription>
        </SheetHeader>
        <div className="py-4 h-[calc(100vh-8rem)]">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 h-full flex flex-col" id="contract-form">
            <ScrollArea className="flex-1 pr-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="contractId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.contractId} *</FormLabel>
                      <FormControl>
                        <Input placeholder="z.B. SC-2024-001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="serviceProviderId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.serviceProvider} *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={i18n.selectServiceProvider} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {corporations.map((corp) => (
                            <SelectItem key={corp.id} value={corp.id}>{corp.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4 items-end">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>{i18n.startDate} *</FormLabel>
                       <Popover open={startDatePickerOpen} onOpenChange={setStartDatePickerOpen}>
                        <div className="relative">
                           <FormControl>
                            <Input
                              value={startDateInputValue}
                              onChange={(e) => handleDateInputChange(e, field, setStartDateInputValue, setSelectedStartDate)}
                              onBlur={(e) => {
                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                if (!isNaN(parsedDate.getTime())) {
                                  field.onChange(parsedDate);
                                  setSelectedStartDate(parsedDate);
                                  setStartDateInputValue(format(parsedDate, dateFormat));
                                } else if (!e.target.value) {
                                  field.onChange(undefined);
                                  setSelectedStartDate(undefined);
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
                        <PopoverContent className="w-auto p-0 bg-input" align="start">
                          <Calendar mode="single" selected={selectedStartDate} onSelect={setSelectedStartDate} initialFocus locale={locale} />
                           <div className="flex justify-end gap-2 p-2 border-t">
                            <Button variant="ghost" size="sm" onClick={() => setStartDatePickerOpen(false)}>{i18n.cancel}</Button>
                            <Button size="sm" onClick={() => {
                              if (selectedStartDate) {
                                field.onChange(selectedStartDate);
                                setStartDateInputValue(format(selectedStartDate, dateFormat));
                              }
                              setStartDatePickerOpen(false);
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
                  name="autoRenews"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-start space-x-3 space-y-0 rounded-md border p-3 h-10 bg-input">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          {i18n.autoRenews}
                        </FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </div>
              {!autoRenews && (
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>{i18n.endDate} *</FormLabel>
                       <Popover open={endDatePickerOpen} onOpenChange={setEndDatePickerOpen}>
                        <div className="relative">
                          <FormControl>
                            <Input
                              value={endDateInputValue}
                              onChange={(e) => handleDateInputChange(e, field, setEndDateInputValue, setSelectedEndDate)}
                              onBlur={(e) => {
                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                if (!isNaN(parsedDate.getTime())) {
                                  field.onChange(parsedDate);
                                  setSelectedEndDate(parsedDate);
                                  setEndDateInputValue(format(parsedDate, dateFormat));
                                } else if (!e.target.value) {
                                  field.onChange(null);
                                  setSelectedEndDate(null);
                                  setEndDateInputValue('');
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
                          <Calendar mode="single" selected={selectedEndDate || undefined} onSelect={setSelectedEndDate} initialFocus locale={locale} />
                           <div className="flex justify-end gap-2 p-2 border-t">
                            <Button variant="ghost" size="sm" onClick={() => setEndDatePickerOpen(false)}>{i18n.cancel}</Button>
                            <Button size="sm" onClick={() => {
                              if (selectedEndDate) {
                                field.onChange(selectedEndDate);
                                setEndDateInputValue(format(selectedEndDate, dateFormat));
                              } else {
                                field.onChange(null);
                                setEndDateInputValue('');
                              }
                              setEndDatePickerOpen(false);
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
              )}
              <FormField
                control={form.control}
                name="cost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.cost} *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">€</span>
                        <Input
                          type="text"
                          placeholder="z.B. 1500,00"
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
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.notes}</FormLabel>
                    <FormControl>
                      <Textarea
                        maxLength={1000}
                        placeholder={i18n.contractNotesPlaceholder}
                        {...field} />
                    </FormControl>
                    <div className="flex justify-end text-xs text-muted-foreground">
                      {notesWatch?.length || 0} / 1000
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="gaugeIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.associatedGauges} *</FormLabel>
                    <FormControl>
                      <ScrollArea className="h-40 rounded-md border p-4">
                        {gauges.map((gauge) => (
                          <FormField
                            key={gauge.id}
                            control={form.control}
                            name="gaugeIds"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={gauge.id}
                                  className="flex flex-row items-start space-x-3 space-y-0 mb-2"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(gauge.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...(field.value || []), gauge.id])
                                          : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== gauge.id
                                            )
                                          )
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal">
                                    {gauge.name} ({gauge.itemNumber})
                                  </FormLabel>
                                </FormItem>
                              )
                            }}
                          />
                        ))}
                      </ScrollArea>
                    </FormControl>
                    <FormDescription>
                      {i18n.associatedGaugesDescription}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="documents"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dokumente</FormLabel>
                    <FormControl>
                      <MultiPdfDropzone
                        onDocumentsChange={field.onChange}
                        initialDocuments={field.value}
                      />
                    </FormControl>
                    <FormDescription>
                      Laden Sie zugehörige Vertragsdokumente hoch (PDF, max. 5MB pro Datei).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              </div>
            </ScrollArea>
          </form>
        </Form>
        </div>
        <SheetFooter className="mt-auto pt-4 border-t">
          <SheetClose asChild>
            <Button type="button" variant="outline">
              {i18n.cancel}
            </Button>
          </SheetClose>
          <Button type="submit" form="contract-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? i18n.saveChanges : i18n.create}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
