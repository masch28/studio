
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
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { Corporation, SupplierEvaluation, SupplierEvaluationFormData } from '@/lib/types';
import { Textarea } from './ui/textarea';
import { addSupplierEvaluationAction, updateSupplierEvaluationAction } from '@/lib/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';

const evaluationFormSchema = z.object({
  corporationId: z.string(),
  date: z.date(),
  evaluatorId: z.string(),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  scores: z.object({
    quality: z.coerce.number().min(1, 'Score is required').max(10),
    delivery: z.coerce.number().min(1, 'Score is required').max(10),
    price: z.coerce.number().min(1, 'Score is required').max(10),
    service: z.coerce.number().min(1, 'Score is required').max(10),
    sustainability: z.coerce.number().min(1, 'Score is required').max(10),
    foodSafety: z.coerce.number().min(1, 'Score is required').max(10),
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

const ScoreInput = ({ field, label, weight, disabled }: { field: any, label: string, weight: number, disabled?: boolean }) => {
    return (
        <FormField
            control={field.control}
            name={field.name}
            render={({ field: innerField }) => (
            <FormItem>
                <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                        <FormLabel>{label}</FormLabel>
                        <FormDescription className="text-xs">Gewichtung: {weight}%</FormDescription>
                    </div>
                    <Select onValueChange={(value) => innerField.onChange(Number(value))} value={String(innerField.value || '')} disabled={disabled}>
                        <FormControl>
                        <SelectTrigger className="w-[120px]">
                            <SelectValue placeholder="Punkte" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {Array.from({ length: 10 }, (_, i) => 10 - i).map(num => (
                            <SelectItem key={num} value={String(num)}>{num} {num === 1 ? 'Punkt' : 'Punkte'}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
                 <FormMessage className="pl-1" />
            </FormItem>
            )}
        />
    )
}

export function SupplierEvaluationForm({ corporation, evaluation, open, onOpenChange, onSuccess }: SupplierEvaluationFormProps) {
  const { toast } = useToast();
  const { i18n } = useI18n();
  const isEditMode = !!evaluation;
  const [overallScore, setOverallScore] = useState(0);

  const form = useForm<EvaluationFormValues>({
    resolver: zodResolver(evaluationFormSchema),
    defaultValues: {
      corporationId: corporation.id,
      date: new Date(),
      evaluatorId: 'person-1', // Mock current user
      notes: '',
      scores: {
        quality: 10,
        delivery: 10,
        price: 10,
        service: 10,
        sustainability: 10,
        foodSafety: 10,
      }
    },
  });
  
  const watchedScores = form.watch('scores');

  useEffect(() => {
    if (watchedScores) {
      const { quality, delivery, price, service, sustainability, foodSafety } = watchedScores;
      const calculatedScore =
        (quality * 0.4) +
        (delivery * 0.2) +
        (price * 0.15) +
        (service * 0.15) +
        (sustainability * 0.05) +
        (foodSafety * 0.05);
      setOverallScore(parseFloat(calculatedScore.toFixed(2)));
    }
  }, [watchedScores, watchedScores.quality, watchedScores.delivery, watchedScores.price, watchedScores.service, watchedScores.sustainability, watchedScores.foodSafety]);
  
   useEffect(() => {
    if (open) {
      form.reset({
        corporationId: corporation.id,
        date: evaluation ? new Date(evaluation.date) : new Date(),
        evaluatorId: 'person-1', // Mock current user
        notes: evaluation?.notes ?? '',
        scores: evaluation?.scores ?? { quality: 10, delivery: 10, price: 10, service: 10, sustainability: 10, foodSafety: 10 }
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
            Bewerten Sie den Lieferanten anhand der folgenden Kriterien von 1 (sehr schlecht) bis 10 (hervorragend).
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          <Form {...form}>
            <form id="evaluation-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
              <ScoreInput field={{control: form.control, name: 'scores.quality'}} label="Qualität" weight={40} disabled={form.formState.isSubmitting} />
              <ScoreInput field={{control: form.control, name: 'scores.delivery'}} label="Lieferzuverlässigkeit" weight={20} disabled={form.formState.isSubmitting} />
              <ScoreInput field={{control: form.control, name: 'scores.price'}} label="Preis" weight={15} disabled={form.formState.isSubmitting} />
              <ScoreInput field={{control: form.control, name: 'scores.service'}} label="Service" weight={15} disabled={form.formState.isSubmitting} />
              <ScoreInput field={{control: form.control, name: 'scores.sustainability'}} label="Nachhaltigkeit" weight={5} disabled={form.formState.isSubmitting} />
              <ScoreInput field={{control: form.control, name: 'scores.foodSafety'}} label="Lebensmittelsicherheit" weight={5} disabled={form.formState.isSubmitting} />
              
              <div className="flex items-center justify-between bg-muted/50 p-3 rounded-lg mt-4">
                <span className="font-semibold">Gesamtpunktzahl:</span>
                <span className="text-xl font-bold">{overallScore.toFixed(2)} / 10.00</span>
              </div>
              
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
        <SheetFooter className="mt-auto pt-4 border-t">
          <div className="flex justify-end gap-2">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                {i18n.cancel}
              </Button>
            </SheetClose>
            <Button type="submit" form="evaluation-form" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {i18n.save}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
