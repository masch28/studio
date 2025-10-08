
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, parse, isValid } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';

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
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { createAuditAction, updateAuditAction, getAllGauges, getAllPeople, getAllCorporations, getAllTestPlans } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { Gauge, Person, Corporation, Audit, TestPlan, AuditFormData } from '@/lib/types';
import { AUDIT_CATEGORIES, DEPARTMENTS } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

const auditFormSchema = z.object({
  auditId: z.string().min(1, 'Audit ID is required.'),
  gaugeId: z.string().optional(),
  category: z.enum(AUDIT_CATEGORIES, { required_error: 'Category is required.' }),
  department: z.string().optional(),
  product: z.string().optional(),
  customerId: z.string().optional(),
  dueDate: z.date().optional().nullable(),
  interval: z.string().optional(),
  responsibleId: z.string().min(1, 'Responsible person is required.'),
  serviceProviderId: z.string().optional(),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  testPlanId: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.category === 'External Lab' && !data.serviceProviderId) {
        ctx.addIssue({
            code: 'custom',
            path: ['serviceProviderId'],
            message: 'A service provider is required for external lab tests.',
        });
    }
    if ((data.category === 'Production-accompanying' || data.category === 'Sonderprüfung') && !data.dueDate && !data.interval) {
        ctx.addIssue({
            code: 'custom',
            path: ['interval'],
            message: 'Bitte geben Sie entweder ein Fälligkeitsdatum oder ein Intervall an.',
        });
    }
    if ((data.category === 'Internal Lab' || data.category === 'External Lab') && !data.dueDate) {
        ctx.addIssue({
            code: 'custom',
            path: ['dueDate'],
            message: 'Due date is required for this category.',
        });
    }
});


type AuditFormValues = z.infer<typeof auditFormSchema>;

interface AuditFormProps {
  audit?: Audit;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AuditForm({ audit, open, onOpenChange, onSuccess }: AuditFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const isEditMode = !!audit;
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';
  
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [testPlans, setTestPlans] = useState<TestPlan[]>([]);
  
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null | undefined>(undefined);
  const [dateInputValue, setDateInputValue] = useState('');
  

  const form = useForm<AuditFormValues>({
    resolver: zodResolver(auditFormSchema),
    defaultValues: {
        auditId: '',
        gaugeId: '',
        category: 'Sonderprüfung',
        department: undefined,
        product: '',
        customerId: '',
        dueDate: null,
        interval: '',
        responsibleId: '',
        serviceProviderId: undefined,
        notes: '',
        testPlanId: undefined,
    },
  });

  const fetchInitialData = useCallback(async () => {
    const [gaugeData, peopleData, corpData, testPlanData] = await Promise.all([
      getAllGauges(),
      getAllPeople(),
      getAllCorporations(),
      getAllTestPlans(),
    ]);
    setGauges(gaugeData);
    setPeople(peopleData);
    setCorporations(corpData);
    setTestPlans(testPlanData);
  }, []);

  useEffect(() => {
    if (open) {
      fetchInitialData();
      const category = audit?.category ?? 'Sonderprüfung';
      let initialDate: Date | null = null;
      if (audit?.dueDate) {
        initialDate = new Date(audit.dueDate);
      } else if (category !== 'Production-accompanying' && category !== 'Sonderprüfung') {
        initialDate = new Date();
      }
      
       form.reset({
        auditId: audit?.auditId ?? '',
        gaugeId: audit?.gaugeId ?? '',
        category: category,
        department: audit?.department ?? undefined,
        product: audit?.product ?? '',
        customerId: audit?.customerId ?? '',
        dueDate: initialDate,
        interval: audit?.interval ?? '',
        responsibleId: audit?.responsibleId ?? '',
        serviceProviderId: audit?.serviceProviderId ?? undefined,
        notes: audit?.notes ?? '',
        testPlanId: audit?.testPlanId ?? undefined,
      });

      setSelectedDate(initialDate);
      setDateInputValue(initialDate ? format(initialDate, dateFormat) : '');
    }
  }, [open, audit, fetchInitialData, dateFormat, form]);

  const onSubmit = async (values: AuditFormValues) => {
    const action = isEditMode ? updateAuditAction.bind(null, audit!.id) : createAuditAction;
    
    const submissionValues: AuditFormData = {
        ...values,
        gaugeId: values.gaugeId === 'none' ? undefined : values.gaugeId,
    }

    const result = await action(submissionValues);

    if (result.success) {
      toast({
        title: isEditMode ? 'Prüfung aktualisiert' : 'Prüfung erstellt',
        description: 'Die Prüfung wurde erfolgreich gespeichert.',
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
  
  const category = form.watch('category');
  const notesWatch = form.watch('notes');
  
    const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        let formattedValue = rawValue;

        if (language === 'de') {
            if (rawValue.length > 2 && rawValue.length <= 4) {
                formattedValue = `${rawValue.slice(0, 2)}.${rawValue.slice(2)}`;
            } else if (rawValue.length > 4) {
                formattedValue = `${rawValue.slice(0, 2)}.${rawValue.slice(2, 4)}.${rawValue.slice(4, 8)}`;
            }
        } else { // en-US format MM/dd/yyyy
             if (rawValue.length > 2 && rawValue.length <= 4) {
                formattedValue = `${rawValue.slice(0, 2)}/${rawValue.slice(2)}`;
            } else if (rawValue.length > 4) {
                formattedValue = `${rawValue.slice(0, 2)}/${rawValue.slice(2, 4)}/${rawValue.slice(4, 8)}`;
            }
        }
        
        setDateInputValue(formattedValue);

        const parsedDate = parse(formattedValue, dateFormat, new Date());
        if (isValid(parsedDate)) {
            field.onChange(parsedDate);
            setSelectedDate(parsedDate);
        }
    };

   const handleDateInputBlur = (e: React.FocusEvent<HTMLInputElement>, field: any) => {
    const rawValue = e.target.value;
    const parsedDate = parse(rawValue, dateFormat, new Date());
    if (isValid(parsedDate)) {
      field.onChange(parsedDate);
      setSelectedDate(parsedDate);
      setDateInputValue(format(parsedDate, dateFormat));
    } else if (!rawValue) {
        field.onChange(null);
        setSelectedDate(null);
    } else {
        setDateInputValue(rawValue);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl flex flex-col">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Prüfung bearbeiten' : 'Neue Prüfung erstellen'}</DialogTitle>
          <DialogDescription>
            {'Füllen Sie die Details aus, um eine neue Prüfung zu planen.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          <Form {...form}>
            <form id="audit-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                 <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{i18n.category} *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder={i18n.selectCategory} />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {AUDIT_CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat}>{i18n[cat.toLowerCase().replace(/\s+/g, '').replace('-', '') as keyof typeof i18n] || cat}</SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="auditId"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Prüf-ID *</FormLabel>
                        <FormControl>
                        <Input placeholder="z.B. SP-001" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
              </div>

               <FormField
                  control={form.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Abteilung</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(value === "none" ? undefined : value)}
                        value={field.value ?? "none"}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Abteilung auswählen" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Keine Abteilung</SelectItem>
                          {DEPARTMENTS.map(dep => (
                            <SelectItem key={dep} value={dep}>{dep}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              <FormField
                control={form.control}
                name="testPlanId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prüfplan (Optional)</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(value === "none" ? undefined : value)}
                      value={field.value ?? "none"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Wählen Sie einen Prüfplan aus" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Kein Prüfplan</SelectItem>
                        {testPlans.map(plan => (
                          <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription className="text-xs">Verknüpfen Sie diese Prüfung mit einem bestehenden Prüfplan.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="gaugeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.gauge}</FormLabel>
                      <Select onValueChange={(value) => field.onChange(value === "none" ? undefined : value)} value={field.value || 'none'}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={i18n.selectGauge} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Kein spezifisches Prüfmittel</SelectItem>
                          {gauges.map(g => (
                            <SelectItem key={g.id} value={g.id}>{g.name} ({g.itemNumber})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="product"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Produkt / Charge</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.productPlaceholder} {...field} />
                      </FormControl>
                      <FormDescription className="text-xs">{i18n.productDescription}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              {(category === 'Sonderprüfung' || category === 'Production-accompanying') && (
                 <FormField
                    control={form.control}
                    name="customerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Kunde (Optional)</FormLabel>
                        <Select onValueChange={(value) => field.onChange(value === "none" ? undefined : value)} value={field.value || 'none'}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Kunde auswählen" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Kein Kunde</SelectItem>
                            {corporations.filter(c => c.type === 'Kunde').map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              )}
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="interval"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Intervall / Auslöser</FormLabel>
                        <FormControl>
                            <Input placeholder="z.B. Pro Charge, alle 2 Jahre" {...field} />
                        </FormControl>
                        <FormDescription className="text-xs">Geben Sie an, wann die Prüfung ausgelöst wird.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                        <FormItem className="flex flex-col justify-end">
                        <FormLabel>{i18n.dueDate}</FormLabel>
                        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                            <div className="relative">
                            <FormControl>
                                <Input
                                value={dateInputValue}
                                onChange={(e) => handleDateInputChange(e, field)}
                                onBlur={(e) => handleDateInputBlur(e, field)}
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
                            <Calendar mode="single" selected={selectedDate || undefined} onSelect={setSelectedDate} initialFocus />
                            <div className="flex justify-end gap-2 p-2 border-t">
                                <Button variant="ghost" size="sm" onClick={() => setDatePickerOpen(false)}>{i18n.cancel}</Button>
                                <Button size="sm" onClick={() => {
                                if (selectedDate) {
                                    field.onChange(selectedDate);
                                    setDateInputValue(format(selectedDate, dateFormat));
                                } else {
                                    field.onChange(null);
                                    setDateInputValue('');
                                }
                                setDatePickerOpen(false);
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

              {category === 'External Lab' && (
                <FormField
                  control={form.control}
                  name="serviceProviderId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.externalLab} *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={i18n.selectServiceProvider} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {corporations.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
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
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.notes}</FormLabel>
                    <FormControl>
                      <Textarea
                        maxLength={1000}
                        placeholder={i18n.auditNotesPlaceholder}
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
            </form>
          </Form>
        </div>
        <DialogFooter className="mt-auto">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {i18n.cancel}
            </Button>
          </DialogClose>
          <Button type="submit" form="audit-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? i18n.saveChanges : 'Prüfung erstellen'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
