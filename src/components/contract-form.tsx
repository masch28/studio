
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import type { Gauge, ServiceContract } from '@/lib/types';
import { addServiceContractAction, updateServiceContractAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Textarea } from './ui/textarea';
import { getAllGauges } from '@/lib/data';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';
import { Input } from './ui/input';

const contractFormSchema = z.object({
  contractId: z.string().min(1, 'Contract ID is required.'),
  cost: z.coerce.number().min(0, 'Cost must be a positive number.'),
  notes: z.string().optional(),
  gaugeIds: z.array(z.string()).min(1, 'At least one gauge must be selected.'),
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
  const { i18n } = useI18n();
  const isEditMode = !!contract;
  const [gauges, setGauges] = useState<Gauge[]>([]);

  const form = useForm<ContractFormValues>({
    resolver: zodResolver(contractFormSchema),
    defaultValues: {
      contractId: contract?.contractId ?? '',
      cost: contract?.cost ?? 0,
      notes: contract?.notes ?? '',
      gaugeIds: contract?.gaugeIds ?? [],
    },
  });

  useEffect(() => {
    if (open) {
      getAllGauges().then(setGauges);
      form.reset({
        contractId: contract?.contractId ?? '',
        cost: contract?.cost ?? 0,
        notes: contract?.notes ?? '',
        gaugeIds: contract?.gaugeIds ?? [],
      });
    }
  }, [open, contract, form]);

  const onSubmit = async (values: ContractFormValues) => {
    const action = isEditMode ? updateServiceContractAction.bind(null, contract!.id) : addServiceContractAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? 'Contract Updated' : 'Contract Created',
        description: 'The service contract has been saved.',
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Service Contract' : 'Add New Service Contract'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Make changes to the contract below.' : 'Fill in the details for the new service contract.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="contractId"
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
              name="cost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Cost ($)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 1500.00" {...field} />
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
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Add any relevant notes about the contract..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="gaugeIds"
              render={() => (
                <FormItem>
                   <div className="mb-4">
                    <FormLabel className="text-base">Associated Gauges</FormLabel>
                    <FormDescription>
                        Select all gauges that are covered by this service contract.
                    </FormDescription>
                  </div>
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
                            className="flex flex-row items-start space-x-3 space-y-0"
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
                {isEditMode ? i18n.saveChanges : i18n.create}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
