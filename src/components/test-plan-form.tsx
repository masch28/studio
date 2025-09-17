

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
import type { TestPlan, Person, GaugeTypeObject } from '@/lib/types';
import { TEST_PLAN_INTERVALS } from '@/lib/types';
import { createTestPlanAction, updateTestPlanAction, getAllPeople, getAllGaugeTypes } from '@/lib/actions';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';

const testPlanFormSchema = z.object({
  planId: z.string().min(1, 'Plan ID is required.'),
  name: z.string().min(1, 'Plan name is required.'),
  description: z.string().max(1000, "Description cannot exceed 1000 characters.").optional(),
  interval: z.enum(TEST_PLAN_INTERVALS),
  methods: z.string().min(1, 'At least one method is required.').max(1000, "Methods cannot exceed 1000 characters."),
  requiredGaugeTypes: z.array(z.string()).min(1, 'At least one gauge type must be selected.'),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
});

type TestPlanFormValues = z.infer<typeof testPlanFormSchema>;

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

  const form = useForm<TestPlanFormValues>({
    resolver: zodResolver(testPlanFormSchema),
    defaultValues: {
      planId: '',
      name: '',
      description: '',
      interval: 'on-demand',
      methods: '',
      requiredGaugeTypes: [],
      responsibleId: '',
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
        description: testPlan?.description ?? '',
        interval: testPlan?.interval ?? 'on-demand',
        methods: testPlan?.methods ?? '',
        requiredGaugeTypes: testPlan?.requiredGaugeTypes ?? [],
        responsibleId: testPlan?.responsibleId ?? '',
      });
    }
  }, [open, testPlan, form]);


  const onSubmit = async (values: TestPlanFormValues) => {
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
  
  const descriptionWatch = form.watch('description');
  const methodsWatch = form.watch('methods');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Prüfplan bearbeiten' : 'Neuen Prüfplan erstellen'}</DialogTitle>
          <DialogDescription>
            Definieren Sie einen standardisierten Plan für wiederkehrende Prüfungen.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="planId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prüfplan-ID *</FormLabel>
                      <FormControl>
                        <Input placeholder="z.B. PP001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
              </div>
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
                    <div className="flex justify-end text-xs text-muted-foreground">
                      {descriptionWatch?.length || 0} / 1000
                    </div>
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
                      <FormLabel>Verantwortlicher *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Wählen Sie eine Person" />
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
                    <FormLabel>Prüfmethoden / Produktionsschritte *</FormLabel>
                    <FormControl>
                      <Textarea
                        maxLength={1000}
                        placeholder="Beschreiben Sie die einzelnen Schritte der Prüfung, z.B. pro Produktionsschritt (Druck, Weiterverarbeitung, Labor)"
                        {...field} />
                    </FormControl>
                    <div className="flex justify-end text-xs text-muted-foreground">
                      {methodsWatch?.length || 0} / 1000
                    </div>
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
                                  {i18n[(type.name.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type.name}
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
              <DialogFooter className="pt-4">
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
