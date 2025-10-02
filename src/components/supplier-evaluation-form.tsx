
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, Star } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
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
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { Corporation, SupplierEvaluation, SupplierEvaluationFormData } from '@/lib/types';
import { Textarea } from './ui/textarea';
import { cn } from '@/lib/utils';
import { addSupplierEvaluationAction, updateSupplierEvaluationAction } from '@/lib/actions';

const evaluationFormSchema = z.object({
  corporationId: z.string(),
  date: z.date(),
  evaluatorId: z.string(),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  scores: z.object({
    quality: z.number().min(1, 'Quality score is required (1-5).').max(5),
    delivery: z.number().min(1, 'Delivery score is required (1-5).').max(5),
    price: z.number().min(1, 'Price score is required (1-5).').max(5),
    communication: z.number().min(1, 'Communication score is required (1-5).').max(5),
  }),
});

type EvaluationFormValues = z.infer<typeof evaluationFormSchema>;

interface SupplierEvaluationFormProps {
  corporation: Corporation;
  evaluation?: SupplierEvaluation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const StarRating = ({ value, onChange, disabled }: { value: number, onChange: (value: number) => void, disabled?: boolean }) => {
  const [hoverValue, setHoverValue] = useState<number | undefined>(undefined);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((starValue) => (
        <Star
          key={starValue}
          className={cn(
            "h-6 w-6 cursor-pointer transition-colors",
            (hoverValue || value) >= starValue ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground",
            disabled && "cursor-not-allowed"
          )}
          onClick={() => !disabled && onChange(starValue)}
          onMouseEnter={() => !disabled && setHoverValue(starValue)}
          onMouseLeave={() => !disabled && setHoverValue(undefined)}
        />
      ))}
    </div>
  );
};


export function SupplierEvaluationForm({ corporation, evaluation, open, onOpenChange, onSuccess }: SupplierEvaluationFormProps) {
  const { toast } = useToast();
  const { i18n } = useI18n();
  const isEditMode = !!evaluation;

  const form = useForm<EvaluationFormValues>({
    resolver: zodResolver(evaluationFormSchema),
    defaultValues: {
      corporationId: corporation.id,
      date: new Date(),
      evaluatorId: 'person-1', // Mock current user
      notes: '',
      scores: {
        quality: 0,
        delivery: 0,
        price: 0,
        communication: 0,
      }
    },
  });
  
   useEffect(() => {
    if (open) {
      form.reset({
        corporationId: corporation.id,
        date: evaluation ? new Date(evaluation.date) : new Date(),
        evaluatorId: 'person-1', // Mock current user
        notes: evaluation?.notes ?? '',
        scores: evaluation?.scores ?? { quality: 0, delivery: 0, price: 0, communication: 0 }
      });
    }
  }, [open, corporation.id, evaluation, form]);

  const onSubmit = async (values: EvaluationFormValues) => {
    const action = isEditMode 
      ? updateSupplierEvaluationAction.bind(null, corporation.id, evaluation!.id)
      : addSupplierEvaluationAction;
    
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? 'Bewertung aktualisiert' : 'Bewertung hinzugefügt',
        description: `Die Bewertung für ${corporation.name} wurde erfolgreich gespeichert.`,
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg flex flex-col">
        <SheetHeader>
          <SheetTitle>{isEditMode ? `Bewertung für ${corporation.name} bearbeiten` : `Neue Bewertung für ${corporation.name}`}</SheetTitle>
          <SheetDescription>
            Bewerten Sie den Lieferanten anhand der folgenden Kriterien.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          <Form {...form}>
            <form id="evaluation-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
              <FormField
                  control={form.control}
                  name="scores.quality"
                  render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                      <FormLabel>Qualität der Produkte/Dienstleistungen</FormLabel>
                      <FormControl>
                        <StarRating value={field.value} onChange={field.onChange} disabled={form.formState.isSubmitting} />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
              />
              <FormField
                  control={form.control}
                  name="scores.delivery"
                  render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                      <FormLabel>Lieferzuverlässigkeit / Termintreue</FormLabel>
                      <FormControl>
                          <StarRating value={field.value} onChange={field.onChange} disabled={form.formState.isSubmitting} />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
              />
              <FormField
                  control={form.control}
                  name="scores.price"
                  render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                      <FormLabel>Preisgestaltung / Kosten-Nutzen</FormLabel>
                      <FormControl>
                        <StarRating value={field.value} onChange={field.onChange} disabled={form.formState.isSubmitting} />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
              />
              <FormField
                  control={form.control}
                  name="scores.communication"
                  render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                      <FormLabel>Kommunikation & Service</FormLabel>
                      <FormControl>
                        <StarRating value={field.value} onChange={field.onChange} disabled={form.formState.isSubmitting} />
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
                    <FormLabel>Notizen</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Fügen Sie relevante Kommentare zur Bewertung hinzu..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </div>
        <SheetFooter className="mt-auto">
          <SheetClose asChild>
            <Button type="button" variant="outline">
              {i18n.cancel}
            </Button>
          </SheetClose>
          <Button type="submit" form="evaluation-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {i18n.save}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
