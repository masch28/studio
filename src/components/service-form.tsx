

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, parse } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, Mail, AlertTriangle } from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import type { Gauge, Corporation } from '@/lib/types';
import { sendGaugeForServiceAction, getAllCorporations, getAllGauges } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from './ui/textarea';
import { useI18n } from '@/hooks/use-i18n';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Checkbox } from './ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';


const serviceFormSchema = z.object({
  serviceProviderId: z.string().min(1, 'A service provider is required.'),
  sentForServiceDate: z.date({ required_error: 'Service date is required.' }),
  expectedReturnDate: z.date().optional(),
  replacementGaugeId: z.string().optional(),
  serviceNotes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  trackingNumber: z.string().optional(),
  sendEmailNotification: z.boolean().default(false),
});


type ServiceFormValues = z.infer<typeof serviceFormSchema>;

interface ServiceFormProps {
  gauge: Gauge;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ServiceForm({ gauge, open, onOpenChange, onSuccess }: ServiceFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [availableGauges, setAvailableGauges] = useState<Gauge[]>([]);
  
  const [sentDatePickerOpen, setSentDatePickerOpen] = useState(false);
  const [returnDatePickerOpen, setReturnDatePickerOpen] = useState(false);
  const [selectedSentDate, setSelectedSentDate] = useState<Date | undefined>(undefined);
  const [selectedReturnDate, setSelectedReturnDate] = useState<Date | undefined>(undefined);
  const [sentDateInputValue, setSentDateInputValue] = useState('');
  const [returnDateInputValue, setReturnDateInputValue] = useState('');
  const [showInsuranceWarning, setShowInsuranceWarning] = useState(false);

  const fetchInitialData = useCallback(async () => {
    const [corpData, gaugeData] = await Promise.all([
      getAllCorporations(),
      getAllGauges()
    ]);
    setCorporations(corpData);
    setAvailableGauges(gaugeData.filter(g => g.id !== gauge.id && g.status !== 'Blocked' && g.status !== 'In Service'));
  }, [gauge.id]);

  useEffect(() => {
    if (open) {
      fetchInitialData();
    }
  }, [open, fetchInitialData]);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      sentForServiceDate: new Date(),
      serviceProviderId: gauge.calibratingCorporation?.id,
      sendEmailNotification: false,
    },
  });
  
  useEffect(() => {
      if (open) {
          const initialValues = {
            sentForServiceDate: new Date(),
            serviceProviderId: gauge.calibratingCorporation?.id,
            replacementGaugeId: undefined,
            serviceNotes: '',
            expectedReturnDate: undefined,
            trackingNumber: '',
            sendEmailNotification: false,
          };
          form.reset(initialValues);
          setSelectedSentDate(initialValues.sentForServiceDate);
          setSelectedReturnDate(initialValues.expectedReturnDate);
          setSentDateInputValue(format(initialValues.sentForServiceDate, dateFormat));
          setReturnDateInputValue('');
      }
  }, [gauge, open, form, dateFormat]);
  
  useEffect(() => {
    const carrier = gauge.preferredCarrier;
    
    if (carrier && carrier.type === 'Spedition' && gauge.acquisitionCost && carrier.standardInsuranceAmount && gauge.acquisitionCost > carrier.standardInsuranceAmount) {
        setShowInsuranceWarning(true);
    } else {
        setShowInsuranceWarning(false);
    }
}, [gauge.preferredCarrier, gauge.acquisitionCost]);


  const onSubmit = async (values: ServiceFormValues) => {
    const result = await sendGaugeForServiceAction(gauge.id, values);

    if (result.success) {
      toast({
        title: i18n.gaugeSentForService,
        description: i18n.gaugeSentForServiceDesc.replace('{gaugeName}', gauge.name),
      });
      if (result.mailtoLink) {
        window.location.href = result.mailtoLink;
      }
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
  
  const notesWatch = form.watch('serviceNotes');
  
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{i18n.sendForServiceTitle}</DialogTitle>
          <DialogDescription>
            {i18n.sendForServiceDesc.replace('{gaugeName}', gauge.name)}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                        {corporations
                          .filter(c => c.type !== 'Spedition')
                          .map(corp => (
                          <SelectItem key={corp.id} value={corp.id}>{corp.name} <span className='text-muted-foreground ml-2'>({i18n[corp.type?.toLowerCase() as keyof typeof i18n] || corp.type})</span></SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {showInsuranceWarning && (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>{i18n.insuranceWarningTitle}</AlertTitle>
                    <AlertDescription>
                        {i18n.insuranceWarningDescription
                        .replace('{carrier}', gauge.preferredCarrier?.name || 'dem Spediteur')
                        .replace('{amount}', new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' }).format(gauge.preferredCarrier?.standardInsuranceAmount || 0))
                        .replace('{cost}', new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' }).format(gauge.acquisitionCost!))}
                    </AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="sentForServiceDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>{i18n.sentDate} *</FormLabel>
                       <Popover open={sentDatePickerOpen} onOpenChange={setSentDatePickerOpen}>
                        <div className="relative">
                          <FormControl>
                            <Input
                              value={sentDateInputValue}
                              onChange={(e) => handleDateInputChange(e, field, setSentDateInputValue, setSelectedSentDate)}
                               onBlur={(e) => {
                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                if (!isNaN(parsedDate.getTime())) {
                                  field.onChange(parsedDate);
                                  setSelectedSentDate(parsedDate);
                                  setSentDateInputValue(format(parsedDate, dateFormat));
                                } else if (!e.target.value) {
                                  field.onChange(undefined);
                                  setSelectedSentDate(undefined);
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
                            selected={selectedSentDate}
                            onSelect={setSelectedSentDate}
                            disabled={(date) => date < new Date('1900-01-01')}
                            initialFocus
                          />
                          <div className="flex justify-end gap-2 p-2 border-t">
                            <Button variant="ghost" size="sm" onClick={() => setSentDatePickerOpen(false)}>{i18n.cancel}</Button>
                            <Button size="sm" onClick={() => {
                              if (selectedSentDate) {
                                field.onChange(selectedSentDate);
                                setSentDateInputValue(format(selectedSentDate, dateFormat));
                              }
                              setSentDatePickerOpen(false);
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
                  name="expectedReturnDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>{i18n.expectedReturn}</FormLabel>
                      <Popover open={returnDatePickerOpen} onOpenChange={setReturnDatePickerOpen}>
                        <div className="relative">
                           <FormControl>
                            <Input
                              value={returnDateInputValue}
                              onChange={(e) => handleDateInputChange(e, field, setReturnDateInputValue, setSelectedReturnDate)}
                              onBlur={(e) => {
                                const parsedDate = parse(e.target.value, dateFormat, new Date());
                                if (!isNaN(parsedDate.getTime())) {
                                  field.onChange(parsedDate);
                                  setSelectedReturnDate(parsedDate);
                                  setReturnDateInputValue(format(parsedDate, dateFormat));
                                } else if (!e.target.value) {
                                  field.onChange(undefined);
                                  setSelectedReturnDate(undefined);
                                  setReturnDateInputValue('');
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
                          <Calendar mode="single" selected={selectedReturnDate} onSelect={setSelectedReturnDate} disabled={(date) => date < new Date()} initialFocus />
                          <div className="flex justify-end gap-2 p-2 border-t">
                            <Button variant="ghost" size="sm" onClick={() => setReturnDatePickerOpen(false)}>{i18n.cancel}</Button>
                            <Button size="sm" onClick={() => {
                              if (selectedReturnDate) {
                                field.onChange(selectedReturnDate);
                                setReturnDateInputValue(format(selectedReturnDate, dateFormat));
                              } else {
                                field.onChange(undefined);
                                setReturnDateInputValue('');
                              }
                              setReturnDatePickerOpen(false);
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

               <FormField
                control={form.control}
                name="trackingNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.trackingNumber}</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n.trackingNumberPlaceholder} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="replacementGaugeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.replacementGaugeOptional}</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(value === "none" ? undefined : value)}
                      value={field.value ?? "none"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={i18n.selectReplacement} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">{i18n.none}</SelectItem>
                        <SelectItem value="provider-replacement">{i18n.providedByProvider}</SelectItem>
                        {availableGauges.map(g => (
                          <SelectItem key={g.id} value={g.id}>{g.name} ({g.itemNumber})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>{i18n.selectReplacementDesc}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="serviceNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.serviceNotesOptional}</FormLabel>
                    <FormControl>
                      <Textarea
                        maxLength={1000}
                        placeholder={i18n.serviceNotesPlaceholder}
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
              
              <FormField
                control={form.control}
                name="sendEmailNotification"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        {i18n.sendEmailNotificationToProvider}
                      </FormLabel>
                      <FormDescription>
                        {i18n.sendEmailNotificationToProviderDesc}
                      </FormDescription>
                    </div>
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
                  {i18n.confirmAndSend}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
