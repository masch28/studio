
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
import { sendGaugeForServiceAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { getAllCorporations, getAllGauges } from '@/lib/data';
import { Textarea } from './ui/textarea';
import { useI18n } from '@/hooks/use-i18n';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';


const serviceFormSchema = z.object({
  serviceProviderId: z.string().min(1, 'A service provider is required.'),
  sentForServiceDate: z.date({ required_error: 'Service date is required.' }),
  expectedReturnDate: z.date().optional(),
  replacementType: z.enum(['none', 'inventory', 'provider'], { required_error: 'Please select a replacement option.'}),
  replacementGaugeId: z.string().optional(),
  serviceNotes: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.replacementType === 'inventory' && !data.replacementGaugeId) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Please select a replacement gauge from the inventory.',
            path: ['replacementGaugeId'],
        });
    }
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
      replacementType: 'none',
    },
  });
  
  useEffect(() => {
      if (open) {
          form.reset({
            sentForServiceDate: new Date(),
            serviceProviderId: gauge.calibratingCorporation?.id,
            replacementType: 'none',
            replacementGaugeId: undefined,
            serviceNotes: '',
            expectedReturnDate: undefined,
          });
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
  
  const replacementType = form.watch('replacementType');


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
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
                control={form.control}
                name="serviceProviderId"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Service Provider</FormLabel>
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
                        <FormItem className="flex flex-col">
                        <FormLabel>Date Sent</FormLabel>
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
                                {field.value ? format(field.value, 'PPP', { locale }) : <span>{i18n.pickADate}</span>}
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
                                locale={locale}
                            />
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
                        <FormItem className="flex flex-col">
                        <FormLabel>Expected Return Date</FormLabel>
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
                                {field.value ? format(field.value, 'PPP', { locale }) : <span>Pick a date (Optional)</span>}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => date < new Date()}
                                initialFocus
                                locale={locale}
                            />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <FormField
              control={form.control}
              name="replacementType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Replacement Gauge</FormLabel>
                   <FormDescription>Is a temporary replacement being used?</FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-3 gap-4"
                    >
                      <FormItem>
                         <FormControl>
                            <RadioGroupItem value="none" id="r-none" className="sr-only" />
                         </FormControl>
                         <Label htmlFor="r-none" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                            No Replacement
                        </Label>
                      </FormItem>
                       <FormItem>
                         <FormControl>
                            <RadioGroupItem value="provider" id="r-provider" className="sr-only" />
                         </FormControl>
                         <Label htmlFor="r-provider" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                           From Provider
                        </Label>
                      </FormItem>
                       <FormItem>
                         <FormControl>
                            <RadioGroupItem value="inventory" id="r-inventory" className="sr-only" />
                         </FormControl>
                         <Label htmlFor="r-inventory" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                            From Inventory
                        </Label>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {replacementType === 'inventory' && (
                <FormField
                    control={form.control}
                    name="replacementGaugeId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Select from Inventory</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a temporary replacement" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {availableGauges.map(g => (
                                    <SelectItem key={g.id} value={g.id}>{g.name} ({g.itemNumber})</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            )}
            
            <FormField
                control={form.control}
                name="serviceNotes"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Service Notes (Optional)</FormLabel>
                    <FormControl>
                        <Textarea
                        placeholder="e.g., Requested 3-point calibration, check for damages..."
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
                Confirm and Send
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    