
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { format, parse, isValid } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { createBegehungAction, updateBegehungAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from './ui/separator';
import { PunktFormCard } from './punkt-form-card';
import { useStorage, useFirebaseApp } from '@/firebase';
import { Loader } from 'lucide-react';
import type { Begehung } from '@/lib/types';

const massnahmeSchema = z.object({
    id: z.string().optional(),
    description: z.string().min(1, 'Description is required'),
    responsiblePerson: z.string().min(1, 'Responsible person is required'),
    dueDate: z.date().nullable(),
});

const punktSchema = z.object({
    id: z.string().optional(),
    description: z.string().min(1, 'Description is required'),
    status: z.enum(['OK', 'Nicht OK']),
    photoUrls: z.array(z.string()).optional(),
    bemerkung: z.string().optional(),
    createdAt: z.any().optional(), // Keep existing timestamps
    updatedAt: z.any().optional(),
    massnahmen: z.array(massnahmeSchema).optional(),
});

const begehungFormSchema = z.object({
  title: z.string().min(1, 'Title is required.'),
  date: z.date({ required_error: 'Date is required.' }),
  participants: z.string().optional(),
  punkte: z.array(punktSchema).min(1, 'At least one inspection point is required.'),
});

type BegehungFormValues = z.infer<typeof begehungFormSchema>;

interface BegehungFormProps {
  begehung?: Begehung;
}


export function BegehungForm({ begehung }: BegehungFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const dateFormat = 'dd.MM.yyyy';
  const router = useRouter();
  const app = useFirebaseApp(); 

  const isEditMode = !!begehung;

  const [datePickerOpen, setDatePickerOpen] = useState(false);
  
  const form = useForm<BegehungFormValues>({
    resolver: zodResolver(begehungFormSchema),
    defaultValues: {
      title: '',
      date: new Date(),
      participants: '',
      punkte: [{ description: '', status: 'OK', photoUrls: [], bemerkung: '', massnahmen: [] }],
    },
  });

  useEffect(() => {
      if (begehung) {
          form.reset({
              title: begehung.title,
              date: new Date(begehung.date),
              participants: begehung.participants?.join(', ') || '',
              punkte: begehung.punkte?.map(p => ({
                ...p,
                massnahmen: p.massnahmen?.map(m => ({ ...m, dueDate: m.dueDate ? new Date(m.dueDate) : null })) || []
              })) || [{ description: '', status: 'OK', photoUrls: [], bemerkung: '', massnahmen: [] }],
          })
      }
  }, [begehung, form]);
  
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "punkte",
  });

  const onSubmit = async (values: BegehungFormValues) => {
    const action = isEditMode
        ? updateBegehungAction.bind(null, begehung.id)
        : createBegehungAction;
    
    const result = await action(values as any);

    if (result.success) {
      toast({
        title: isEditMode ? 'Begehung aktualisiert' : 'Begehung erstellt',
        description: 'Die Begehung wurde erfolgreich gespeichert.',
      });
      if (isEditMode) {
        router.push(`/dashboard/begehungen/${begehung.id}`);
      } else {
        router.push('/dashboard/begehungen');
      }
      router.refresh();
    } else {
      toast({
        variant: 'destructive',
        title: 'Fehler',
        description: result.message || 'Ein unbekannter Fehler ist aufgetreten.',
      });
    }
  };
  
  if (!app) {
    return (
        <div className="flex h-full w-full items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Allgemeine Informationen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titel der Begehung *</FormLabel>
                  <FormControl>
                    <Input placeholder="z.B. Monatliche Sicherheitsbegehung Halle 5" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                    <FormItem className="flex flex-col">
                    <FormLabel>Datum der Begehung *</FormLabel>
                    <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <PopoverTrigger asChild>
                        <FormControl>
                            <Button
                            variant={"outline"}
                            className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                            )}
                            >
                            {field.value ? (
                                format(field.value, 'PPP', { locale })
                            ) : (
                                <span>Datum auswählen</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                        </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={(date) => {
                                field.onChange(date);
                                setDatePickerOpen(false);
                            }}
                            disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                    control={form.control}
                    name="participants"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Teilnehmer</FormLabel>
                        <FormControl>
                            <Input placeholder="Namen, mit Komma getrennt" {...field} />
                        </FormControl>
                         <FormDescription>Geben Sie die Namen der Teilnehmer ein.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
            <h2 className="text-xl font-semibold">Prüfpunkte</h2>
            {fields.map((field, index) => (
                <PunktFormCard key={field.id} form={form} index={index} onRemove={() => remove(index)} />
            ))}
             <Button
                type="button"
                variant="outline"
                onClick={() => append({ description: '', status: 'OK', photoUrls: [], bemerkung: '', massnahmen: [] })}
            >
                <PlusCircle className="mr-2 h-4 w-4" />
                Prüfpunkt hinzufügen
            </Button>
        </div>

        <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
                {i18n.cancel}
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Begehung speichern
            </Button>
        </div>
      </form>
    </Form>
  );
}
