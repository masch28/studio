

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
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
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { Gauge, Corporation } from '@/lib/types';
import { sendGaugeForServiceAction, getAllCorporations, getAllGauges } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from './ui/textarea';
import { useI18n } from '@/hooks/use-i18n';
import { Label } from './ui/label';


const serviceFormSchema = z.object({
  serviceProviderId: z.string().min(1, 'A service provider is required.'),
  sentForServiceDate: z.date({ required_error: 'Service date is required.' }),
  expectedReturnDate: z.date().optional(),
  replacementGaugeId: z.string().optional(),
  serviceNotes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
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
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [availableGauges, setAvailableGauges] = useState<Gauge[]>([]);
  
  const [isSentCalOpen, setIsSentCalOpen] = useState(false);
  const [tempSentDate, setTempSentDate] = useState<Date | undefined>(new Date());
  
  const [isReturnCalOpen, setIsReturnCalOpen] = useState(false);
  const [tempReturnDate, setTempReturnDate] = useState<Date | undefined>();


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
          };
          form.reset(initialValues);
          setTempSentDate(initialValues.sentForServiceDate);
          setTempReturnDate(initialValues.expectedReturnDate);
      }
  }, [gauge, open, form]);

  const onSubmit = async (values: ServiceFormValues) => {
    const result = await sendGaugeForServiceAction(gauge.id, values);

    if (result.success) {
      toast({
        title: "Gauge Sent for Service",
        description: `${gauge.name} has been marked as out for service.`,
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
  
  const notesWatch = form.watch('serviceNotes');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Send Gauge for Service</DialogTitle>
          <DialogDescription>
            Log the details for sending "{gauge.name}" for external service or calibration. This will take it out of service.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
                control={form.control}
                name="serviceProviderId"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Service Provider *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a service provider" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {corporations.map(corp => (
                                    <SelectItem key={corp.id} value={corp.id}>{corp.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    <FormMessage />
                    </FormItem>
                )}
            />
            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="sentForServiceDate"
                    render={({ field }) => (
                        <FormItem className="flex flex-col justify-end">
                        <FormLabel>Date Sent *</FormLabel>
                        <Popover open={isSentCalOpen} onOpenChange={setIsSentCalOpen}>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={'outline'}
                                className={cn(
                                    'w-full pl-3 text-left font-normal bg-input',
                                    !field.value && 'text-muted-foreground'
                                )}
                                >
                                {field.value ? format(field.value, 'PPP', { locale }) : <span>{i18n.pickADate}</span>}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 bg-input" align="start">
                            <Calendar
                                mode="single"
                                selected={tempSentDate}
                                onSelect={setTempSentDate}
                                disabled={(date) => date < new Date('1900-01-01')}
                                initialFocus
                                locale={locale}
                            />
                             <div className="p-2 border-t flex justify-end">
                                <Button size="sm" onClick={() => {
                                    if(tempSentDate) field.onChange(tempSentDate);
                                    setIsSentCalOpen(false);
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
                    name="expectedReturnDate"
                    render={({ field }) => (
                        <FormItem className="flex flex-col justify-end">
                        <FormLabel>Expected Return Date</FormLabel>
                        <Popover open={isReturnCalOpen} onOpenChange={setIsReturnCalOpen}>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={'outline'}
                                className={cn(
                                    'w-full pl-3 text-left font-normal bg-input',
                                    !field.value && 'text-muted-foreground'
                                )}
                                >
                                {field.value ? format(field.value, 'PPP', { locale }) : <span>Pick a date (Optional)</span>}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 bg-input" align="start">
                            <Calendar
                                mode="single"
                                selected={tempReturnDate}
                                onSelect={setTempReturnDate}
                                disabled={(date) => date < new Date()}
                                initialFocus
                                locale={locale}
                            />
                             <div className="p-2 border-t flex justify-end">
                                <Button size="sm" onClick={() => {
                                    field.onChange(tempReturnDate);
                                    setIsReturnCalOpen(false);
                                }}>OK</Button>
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
                name="replacementGaugeId"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Replacement Gauge (Optional)</FormLabel>
                    <Select 
                        onValueChange={(value) => field.onChange(value === "none" ? undefined : value)} 
                        value={field.value ?? "none"}
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a temporary replacement" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            <SelectItem value="provider-replacement">Replacement by Provider</SelectItem>
                            {availableGauges.map(g => (
                                <SelectItem key={g.id} value={g.id}>{g.name} ({g.itemNumber})</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <FormDescription>Select a gauge from the inventory to use as a temporary replacement.</FormDescription>
                    <FormMessage />
                    </FormItem>
                )}
            />
            
            <FormField
                control={form.control}
                name="serviceNotes"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Service Notes (Optional)</FormLabel>
                    <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="e.g., Requested 3-point calibration, check for damages..."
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

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {i18n.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm and Send
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    