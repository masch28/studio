

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Loader2, Star, Info } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getYear } from 'date-fns';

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
import { addSupplierEvaluationAction, updateSupplierEvaluationAction } from '@/lib/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { FormDescription } from './ui/form';
import { Input } from './ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const scoreSchema = z.union([z.coerce.number().min(1).max(10), z.literal('N/A')]);

const evaluationFormSchema = z.object({
  corporationId: z.string(),
  date: z.date(),
  evaluationYear: z.coerce.number().min(2000, "Year must be valid."),
  salesVolume: z.coerce.number().optional().nullable(),
  evaluatorId: z.string(),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  scores: z.object({
    quality: z.coerce.number().min(1, 'Score is required').max(10),
    delivery: z.coerce.number().min(1, 'Score is required').max(10),
    price: z.coerce.number().min(1, 'Score is required').max(10),
    service: z.coerce.number().min(1, 'Score is required').max(10),
    sustainability: scoreSchema,
    foodSafety: scoreSchema,
  }),
  manualCertificateScore: z.coerce.number().min(0).max(10).optional().nullable(),
});

type EvaluationFormValues = z.infer<typeof evaluationFormSchema>;

interface SupplierEvaluationFormProps {
  corporation: Corporation;
  evaluation?: SupplierEvaluation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const ScoreInput = ({ field, label, weight, disabled, allowNA = false }: { field: any, label: string, weight: number, disabled?: boolean, allowNA?: boolean }) => {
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
                    <Select onValueChange={(value) => innerField.onChange(value === 'N/A' ? 'N/A' : Number(value))} value={String(innerField.value || '')} disabled={disabled}>
                        <FormControl>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Punkte" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {Array.from({ length: 10 }, (_, i) => 10 - i).map(num => (
                            <SelectItem key={num} value={String(num)}>{num} {num === 1 ? 'Punkt' : 'Punkte'}</SelectItem>
                        ))}
                         {allowNA && (
                            <>
                                <Separator />
                                <SelectItem value="N/A">Nicht anwendbar</SelectItem>
                            </>
                         )}
                        </SelectContent>
                    </Select>
                </div>
                 <FormMessage className="pl-1" />
            </FormItem>
            )}
        />
    )
}

function InnerForm({ corporation, evaluation, onSuccess, onOpenChange }: Omit<SupplierEvaluationFormProps, 'open'>) {
    const { toast } = useToast();
    const { i18n, language } = useI18n();
    const isEditMode = !!evaluation;
    const [overallScore, setOverallScore] = useState(0);

    const form = useForm<EvaluationFormValues>({
        resolver: zodResolver(evaluationFormSchema),
        defaultValues: {
            corporationId: corporation.id,
            date: new Date(),
            evaluationYear: getYear(new Date()) -1,
            salesVolume: null,
            evaluatorId: corporation.internalContactId || '',
            notes: '',
            scores: {
                quality: 7,
                delivery: 7,
                price: 7,
                service: 7,
                sustainability: 7,
                foodSafety: 7,
            },
            manualCertificateScore: null,
        },
    });
    
    const [salesVolumeDisplay, setSalesVolumeDisplay] = useState('');


    const watchedScores = useWatch({ control: form.control, name: 'scores' });
    const firstRenderRef = React.useRef(true);

    useEffect(() => {
        if (firstRenderRef.current) {
            firstRenderRef.current = false;
            return;
        }
        form.setValue('date', new Date());
    }, [watchedScores, form]);
    
    useEffect(() => {
        if (watchedScores) {
            const criteria = [
                { key: 'quality', score: watchedScores.quality, baseWeight: 0.35, isOptional: false },
                { key: 'delivery', score: watchedScores.delivery, baseWeight: 0.20, isOptional: false },
                { key: 'price', score: watchedScores.price, baseWeight: 0.15, isOptional: false },
                { key: 'service', score: watchedScores.service, baseWeight: 0.10, isOptional: false },
                { key: 'sustainability', score: watchedScores.sustainability, baseWeight: 0.05, isOptional: true },
                { key: 'foodSafety', score: watchedScores.foodSafety, baseWeight: 0.05, isOptional: true },
            ];

            const applicableCriteria = criteria.filter(c => c.score !== 'N/A' && c.score !== null && c.score !== undefined && !isNaN(Number(c.score)));
            const naCriteria = criteria.filter(c => c.score === 'N/A' && c.isOptional);

            if (applicableCriteria.length === 0) {
                setOverallScore(0);
                return;
            }
            
            const weightOfNaCriteria = naCriteria.reduce((sum, c) => sum + c.baseWeight, 0);
            
            let weightedSum = 0;
            let totalWeightForApplicable = 0;
            applicableCriteria.forEach(c => {
                totalWeightForApplicable += c.baseWeight;
            });

            if (totalWeightForApplicable > 0) {
                applicableCriteria.forEach(c => {
                    const redistributedWeight = weightOfNaCriteria * (c.baseWeight / totalWeightForApplicable);
                    const finalWeight = c.baseWeight + redistributedWeight;
                    weightedSum += Number(c.score) * finalWeight;
                });
            }

            setOverallScore(parseFloat(weightedSum.toFixed(2)));
        }
    }, [watchedScores]);
  
    useEffect(() => {
        const defaultValues = {
            corporationId: corporation.id,
            date: evaluation ? new Date(evaluation.date) : new Date(),
            evaluationYear: evaluation?.evaluationYear || getYear(new Date()) - 1,
            salesVolume: evaluation?.salesVolume ?? null,
            evaluatorId: evaluation?.evaluatorId || corporation.internalContactId || '',
            notes: evaluation?.notes ?? '',
            scores: evaluation?.scores ?? { quality: 7, delivery: 7, price: 7, service: 7, sustainability: 7, foodSafety: 7 },
            manualCertificateScore: evaluation?.manualCertificateScore ?? null,
        };
        form.reset(defaultValues);
        if (defaultValues.salesVolume) {
            setSalesVolumeDisplay(new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(defaultValues.salesVolume));
        } else {
            setSalesVolumeDisplay('');
        }
        // Reset the ref on form reset to prevent date change on first render of a new form
        firstRenderRef.current = true;
    }, [corporation, evaluation, form, language]);

    const onSubmit = async (values: EvaluationFormValues) => {
        const action = isEditMode 
        ? updateSupplierEvaluationAction.bind(null, corporation.id, evaluation!.id)
        : addSupplierEvaluationAction;
        
        // Convert "N/A" strings to a format the backend can handle if needed, or handle in action
        const submissionData = {
            ...values,
            scores: {
                ...values.scores,
                // The backend needs to know how to interpret "N/A" vs a number
                sustainability: values.scores.sustainability === 'N/A' ? null : values.scores.sustainability,
                foodSafety: values.scores.foodSafety === 'N/A' ? null : values.scores.foodSafety,
            }
        };
        
        const result = await action(submissionData as any); // Cast to any to bypass type mismatch on N/A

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

    const handleSalesVolumeBlur = () => {
        const numericValue = parseLocaleNumber(salesVolumeDisplay);
        if (!isNaN(numericValue)) {
            form.setValue('salesVolume', numericValue, { shouldValidate: true });
            setSalesVolumeDisplay(new Intl.NumberFormat(language, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(numericValue));
        } else {
            form.setValue('salesVolume', null);
            setSalesVolumeDisplay('');
        }
    };

    const handleSalesVolumeFocus = () => {
        const numericValue = parseLocaleNumber(salesVolumeDisplay);
        if (!isNaN(numericValue)) {
            setSalesVolumeDisplay(numericValue.toFixed(2).replace('.', language === 'de' ? ',' : '.'));
        }
    }
  
    const evaluationYear = form.watch('evaluationYear');
  
    const existingYears = corporation.evaluations?.map(e => e.evaluationYear) || [];
    const maxYear = getYear(new Date()) - 1;
    const availableYears = Array.from({length: maxYear - 2022}, (_, i) => maxYear - i)
        .filter(year => !existingYears.includes(year) || (isEditMode && year === evaluation.evaluationYear));

    return (
        <>
            <div className="flex-1 overflow-y-auto -mx-6 px-6">
                <Form {...form}>
                    <form id="evaluation-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="evaluationYear"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Bewertungsjahr</FormLabel>
                                    <Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value)}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Jahr auswählen" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        {availableYears.map(year => (
                                            <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                                        ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="salesVolume"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Umsatzvolumen (€)</FormLabel>
                                        <FormControl>
                                        <div className="relative">
                                            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">€</span>
                                            <Input
                                                type="text"
                                                placeholder="z.B. 150000,00"
                                                value={salesVolumeDisplay}
                                                onChange={(e) => setSalesVolumeDisplay(e.target.value)}
                                                onBlur={handleSalesVolumeBlur}
                                                onFocus={handleSalesVolumeFocus}
                                                className="pl-7"
                                            />
                                        </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <ScoreInput field={{control: form.control, name: 'scores.quality'}} label="Qualität" weight={35} disabled={form.formState.isSubmitting} />
                        <ScoreInput field={{control: form.control, name: 'scores.delivery'}} label="Lieferzuverlässigkeit" weight={20} disabled={form.formState.isSubmitting} />
                        <ScoreInput field={{control: form.control, name: 'scores.price'}} label="Preis" weight={15} disabled={form.formState.isSubmitting} />
                        <ScoreInput field={{control: form.control, name: 'scores.service'}} label="Service" weight={10} disabled={form.formState.isSubmitting} />
                        <ScoreInput field={{control: form.control, name: 'scores.sustainability'}} label="Nachhaltigkeit" weight={5} disabled={form.formState.isSubmitting} allowNA />
                        <ScoreInput field={{control: form.control, name: 'scores.foodSafety'}} label="Lebensmittelsicherheit" weight={5} disabled={form.formState.isSubmitting} allowNA />
                        
                        <div className="pt-4">
                            <div className="flex items-center justify-between bg-muted/50 p-3 rounded-lg">
                                <span className="font-semibold">Punkte aus Kriterien (90%):</span>
                                <span className="text-xl font-bold">{overallScore.toFixed(2)} / 9.00</span>
                            </div>
                        </div>

                        <FormField
                        control={form.control}
                        name="manualCertificateScore"
                        render={({ field }) => (
                            <FormItem>
                            <div className="flex items-center gap-2">
                                <FormLabel>Manueller Zertifikate-Score (10%)</FormLabel>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger type="button" asChild><Info className="h-4 w-4 text-muted-foreground" /></TooltipTrigger>
                                        <TooltipContent>
                                            <p>Geben Sie hier einen Wert ein, um den automatisch berechneten<br /> Zertifikate-Score zu überschreiben. Leer lassen für Automatik.</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </div>
                            <FormControl>
                                <Input
                                    type="number"
                                    min="0"
                                    max="10"
                                    step="0.1"
                                    placeholder="Automatisch berechnet"
                                    {...field}
                                    value={field.value ?? ''}
                                />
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
        </>
    );
}

export function SupplierEvaluationForm({ corporation, evaluation, open, onOpenChange, onSuccess }: SupplierEvaluationFormProps) {
    const isEditMode = !!evaluation;
    const evaluationYear = evaluation?.evaluationYear || getYear(new Date()) - 1;
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-lg flex flex-col">
                <SheetHeader>
                    <SheetTitle>{isEditMode ? `Bewertung für ${corporation.name} bearbeiten` : `Neue Bewertung für ${corporation.name}`}</SheetTitle>
                    <SheetDescription>
                        Bewerten Sie den Lieferanten für den Leistungszeitraum des Jahres {evaluationYear} anhand der folgenden Kriterien von 1 (sehr schlecht) bis 10 (hervorragend).
                    </SheetDescription>
                </SheetHeader>
                {open && <InnerForm corporation={corporation} evaluation={evaluation} onSuccess={onSuccess} onOpenChange={onOpenChange} />}
            </SheetContent>
        </Sheet>
    );
}
