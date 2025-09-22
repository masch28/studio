
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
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
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { Gauge } from '@/lib/types';
import { addTrackingNumberToAction } from '@/lib/actions';
import { useEffect } from 'react';

const trackingFormSchema = z.object({
  trackingNumber: z.string().min(1, 'Tracking number is required.'),
});

type TrackingFormValues = z.infer<typeof trackingFormSchema>;

interface AddTrackingNumberFormProps {
  gauge: Gauge;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddTrackingNumberForm({ gauge, open, onOpenChange, onSuccess }: AddTrackingNumberFormProps) {
  const { toast } = useToast();
  const { i18n } = useI18n();
  const isEditMode = !!gauge.trackingNumber;

  const form = useForm<TrackingFormValues>({
    resolver: zodResolver(trackingFormSchema),
    defaultValues: {
      trackingNumber: '',
    },
  });
  
  useEffect(() => {
    if (open) {
      form.reset({
        trackingNumber: gauge.trackingNumber || '',
      });
    }
  }, [open, gauge, form]);

  const onSubmit = async (values: TrackingFormValues) => {
    const result = await addTrackingNumberToAction(gauge.id, values.trackingNumber);

    if (result.success) {
      toast({
        title: isEditMode ? 'Trackingnummer aktualisiert' : i18n.trackingNumberAdded,
        description: isEditMode 
            ? `Die Trackingnummer für ${gauge.name} wurde aktualisiert.`
            : i18n.trackingNumberAddedDescription.replace('{gaugeName}', gauge.name),
      });
      onSuccess?.();
      onOpenChange(false);
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.failedToAddTrackingNumber,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Trackingnummer bearbeiten' : i18n.addTrackingNumberFor.replace('{gaugeName}', gauge.name)}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Bearbeiten Sie die Trackingnummer für dieses Prüfmittel.' : i18n.addTrackingNumberDescription}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
              <DialogFooter className="pt-4">
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {i18n.cancel}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {i18n.save}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
