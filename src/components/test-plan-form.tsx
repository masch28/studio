

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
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
  DialogBody,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { TestPlan, Person, GaugeTypeObject, TestPlanFormData } from '@/lib/types';
import { TEST_PLAN_INTERVALS, TEST_PLAN_STATUSES } from '@/lib/types';
import { createTestPlanAction, updateTestPlanAction, getAllPeople, getAllGaugeTypes } from '@/lib/actions';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';

const testPlanFormSchema = z.object({
  planId: z.string().min(1, 'Plan ID is required.'),
  name: z.string().min(1, 'Plan name is required.'),
  version: z.string().min(1, 'Version is required.'),
  status: z.enum(TEST_PLAN_STATUSES),
  testObject: z.string().min(1, 'Test object is required.'),
  description: z.string().max(1000, "Description cannot exceed 1000 characters.").optional(),
  interval: z.enum(TEST_PLAN_INTERVALS),
  methods: z.string().min(1, 'At least one method is required.').max(1000, "Methods cannot exceed 1000 characters."),
  acceptanceCriteria: z.string().min(1, 'Acceptance criteria are required.').max(1000, "Acceptance criteria cannot exceed 1000 characters."),
  ootActions: z.string().min(1, 'Out-of-tolerance actions are required.').max(1000, "Out-of-tolerance actions cannot exceed 1000 characters."),
  requiredGaugeTypes: z.array(z.string()).min(1, 'At least one gauge type must be selected.'),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
  referencedDocuments: z.string().max(1000, "References cannot exceed 1000 characters.").optional(),
  documentationRequirements: z.string().max(1000, "Requirements cannot exceed 1000 characters.").optional(),
});


interface TestPlanFormProps {
  testPlan?: TestPlan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TestPlanForm({ testPlan, open, onOpenChange, onSuccess }: TestPlanFormProps) {
  const { toast } = useToast();
  const { i18n } = useI18n();
  const isEditMode = !!testPlan;
  const [people, setPeople] = useState<Person[]>([]);
  const [gaugeTypes, setGaugeTypes] = useState<GaugeTypeObject[]>([]);

  const form = useForm<TestPlanFormData>({
    resolver: zodResolver(testPlanFormSchema),
    defaultValues: {
      planId: '',
      name: '',
      version: '1.0',
      status: 'Draft',
      testObject: '',
      description: '',
      interval: 'on-demand',
      methods: '',
      acceptanceCriteria: '',
      ootActions: '',
      requiredGaugeTypes: [],
      responsibleId: '',
      referencedDocuments: '',
      documentationRequirements: '',
    },
  });
  
  useEffect(() => {
    async function fetchData() {
        const [peopleData, typesData] = await Promise.all([
          getAllPeople(),
          getAllGaugeTypes()
        ]);
        setPeople(peopleData);
        setGaugeTypes(typesData);
    }
    if (open) {
      fetchData();
      form.reset({
        planId: testPlan?.planId ?? '',
        name: testPlan?.name ?? '',
        version: testPlan?.version ?? '1.0',
        status: testPlan?.status ?? 'Draft',
        testObject: testPlan?.testObject ?? '',
        description: testPlan?.description ?? '',
        interval: testPlan?.interval ?? 'on-demand',
        methods: testPlan?.methods ?? '',
        acceptanceCriteria: testPlan?.acceptanceCriteria ?? '',
        ootActions: testPlan?.ootActions ?? '',
        requiredGaugeTypes: testPlan?.requiredGaugeTypes ?? [],
        responsibleId: testPlan?.responsibleId ?? '',
        referencedDocuments: testPlan?.referencedDocuments ?? '',
        documentationRequirements: testPlan?.documentationRequirements ?? '',
      });
    }
  }, [open, testPlan, form]);


  const onSubmit = async (values: TestPlanFormData) => {
    const action = isEditMode ? updateTestPlanAction.bind(null, testPlan!.id) : createTestPlanAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? 'Prüfplan aktualisiert' : 'Prüfplan erstellt',
        description: 'Der Prüfplan wurde erfolgreich gespeichert.',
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
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Prüfplan bearbeiten' : 'Neuen Prüfplan erstellen'}</DialogTitle>
          <DialogDescription>
            Definieren Sie einen standardisierten Plan für wiederkehrende Prüfungen.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <ScrollArea className="h-[70vh] p-1">
              <div className="space-y-4 p-4">
                <div className="grid grid-cols-3 gap-4">
                    <FormField
                    control={form.control}
                    name="planId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{i18n.planId} *</FormLabel>
                        <FormControl>
                            <Input placeholder="z.B. PP001" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="version"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Version *</FormLabel>
                        <FormControl>
                            <Input placeholder="z.B. 1.0" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Status *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Status auswählen" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {TEST_PLAN_STATUSES.map(status => (
                                <SelectItem key={status} value={status}>{status}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Name des Prüfplans *</FormLabel>
                        <FormControl>
                        <Input placeholder="z.B. Laugendurchdringungstest" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="testObject"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Prüfgegenstand *</FormLabel>
                        <FormControl>
                            <Input placeholder="z.B. Gedrucktes DPG-Logo auf Etiketten" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Beschreibung</FormLabel>
                        <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="Beschreiben Sie den Zweck dieses Prüfplans..."
                            {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                    control={form.control}
                    name="interval"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Intervall *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Wählen Sie ein Intervall" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {TEST_PLAN_INTERVALS.map(interval => (
                                <SelectItem key={interval} value={interval}>{i18n[(interval.replace(/-/g, '')) as keyof typeof i18n] || interval}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="responsibleId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{i18n.responsible} *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={i18n.selectPerson} />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {people.map(person => (
                                <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                <FormField
                    control={form.control}
                    name="methods"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Prüfablauf / Arbeitsschritte *</FormLabel>
                        <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="Beschreiben Sie die einzelnen Schritte der Prüfung, z.B. pro Produktionsschritt (Druck, Weiterverarbeitung, Labor)"
                            rows={5}
                            {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="acceptanceCriteria"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Akzeptanzkriterien (Sollwerte & Toleranzen) *</FormLabel>
                        <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="Definieren Sie, wann ein Ergebnis 'in Ordnung' ist. z.B. 'Keine sichtbaren Farbabplatzungen.'"
                            rows={3}
                            {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="ootActions"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Maßnahmen bei Abweichung *</FormLabel>
                        <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="Beschreiben Sie die Maßnahmen, die bei einem 'Nicht bestanden'-Ergebnis zu ergreifen sind. z.B. 'Charge sperren, QM-Leitung informieren.'"
                            rows={3}
                            {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="documentationRequirements"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Dokumentationspflicht</FormLabel>
                        <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="z.B. Ergebnisse sind 10 Jahre aufzubewahren. Protokoll muss vom Prüfer unterschrieben werden."
                            rows={3}
                            {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="referencedDocuments"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Referenzierte Dokumente/Normen</FormLabel>
                        <FormControl>
                        <Textarea
                            maxLength={1000}
                            placeholder="z.B. DPG-Richtlinie für Druckprüfung, ISO 9001:2015"
                            rows={2}
                            {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="requiredGaugeTypes"
                    render={() => (
                    <FormItem>
                        <div className="mb-4">
                        <FormLabel className="text-base">Benötigte Prüfmitteltypen *</FormLabel>
                        <FormDescription>
                            Wählen Sie alle Prüfmitteltypen aus, die für diesen Plan benötigt werden.
                        </FormDescription>
                        </div>
                        <ScrollArea className="h-32 rounded-md border p-4">
                        {gaugeTypes.map((type) => (
                            <FormField
                            key={type.id}
                            control={form.control}
                            name="requiredGaugeTypes"
                            render={({ field }) => {
                                return (
                                <FormItem key={type.id} className="flex flex-row items-start space-x-3 space-y-0 mb-2">
                                    <FormControl>
                                    <Checkbox
                                        checked={field.value?.includes(type.name)}
                                        onCheckedChange={(checked) => {
                                        return checked
                                            ? field.onChange([...(field.value || []), type.name])
                                            : field.onChange(
                                            field.value?.filter((value) => value !== type.name)
                                            );
                                        }}
                                    />
                                    </FormControl>
                                    <FormLabel className="font-normal">
                                    {i18n[(type.name.replace(/\\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type.name}
                                    </FormLabel>
                                </FormItem>
                                );
                            }}
                            />
                        ))}
                        </ScrollArea>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </div>
              </ScrollArea>
              <DialogFooter className="pt-4 border-t">
                <DialogClose asChild>
                  <Button type="button" variant="outline">{i18n.cancel}</Button>
                </DialogClose>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEditMode ? i18n.saveChanges : 'Prüfplan erstellen'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
