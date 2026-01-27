
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, PlusCircle, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';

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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PunktFormCard } from './punkt-form-card';
import { Begehung } from '@/lib/types';
import { useFirestore, useUser } from '@/firebase';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';

const begehungFormSchema = z.object({
  title: z.string().min(1, 'Titel ist erforderlich.'),
  date: z.date({ required_error: 'Datum ist erforderlich.' }),
  participants: z.string().optional(),
  punkte: z.array(z.object({
    id: z.string().optional(),
    description: z.string().min(1, 'Die Beschreibung des Prüfpunktes ist erforderlich.'),
    status: z.enum(['OK', 'Nicht OK']),
    photoUrls: z.array(z.string()).optional(),
    bemerkung: z.string().optional(),
    massnahmen: z.array(z.object({
        id: z.string().optional(),
        description: z.string().min(1, 'Die Beschreibung der Maßnahme ist erforderlich.'),
        responsiblePerson: z.string().min(1, 'Ein Verantwortlicher ist erforderlich.'),
        dueDate: z.date().nullable(),
        status: z.enum(['Offen', 'In Bearbeitung', 'Erledigt']).optional().default('Offen'),
    })).optional(),
  })).optional(),
});


type BegehungFormValues = z.infer<typeof begehungFormSchema>;

interface BegehungFormProps {
  begehung?: Begehung;
}

export function BegehungForm({ begehung }: BegehungFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const router = useRouter();
  const db = useFirestore();
  const { user } = useUser();
  const [isSaving, setIsSaving] = useState(false);
  const isEditMode = !!begehung;

  const form = useForm<BegehungFormValues>({
    resolver: zodResolver(begehungFormSchema),
    defaultValues: {
      title: '',
      date: new Date(),
      participants: '',
      punkte: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'punkte',
  });

  useEffect(() => {
    if (begehung) {
      form.reset({
        title: begehung.title,
        date: new Date(begehung.date),
        participants: begehung.participants?.join(', ') || '',
        punkte: begehung.punkte?.map(p => ({
          ...p,
          massnahmen: p.massnahmen?.map(m => ({ ...m, dueDate: m.dueDate ? new Date(m.dueDate) : null })) || [],
        })) || [],
      });
    }
  }, [begehung, form]);

  const handleMainFormSubmit = async (values: BegehungFormValues) => {
    if (!db || !user) return;
    setIsSaving(true);

    const preparedData = {
        ...values,
        date: values.date.toISOString(),
        participants: values.participants?.split(',').map(p => p.trim()).filter(p => p) || [],
        punkte: values.punkte?.map(p => ({
            ...p,
            id: p.id?.startsWith('temp-') ? uuidv4() : (p.id || uuidv4()),
            createdAt: (p as any).createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            massnahmen: p.massnahmen?.map(m => ({
                ...m,
                id: m.id?.startsWith('temp-') ? uuidv4() : (m.id || uuidv4()),
                dueDate: m.dueDate ? m.dueDate.toISOString() : null,
            })) || [],
        })) || [],
    };
    
    try {
        if (isEditMode) {
            const docRef = doc(db, 'begehungen', begehung.id);
            await updateDoc(docRef, {
                ...preparedData,
                updatedAt: serverTimestamp(),
            });
            toast({ title: 'Begehung aktualisiert', description: 'Die Änderungen wurden gespeichert.' });
            router.push(`/dashboard/begehungen/${begehung.id}`);
        } else {
            const docRef = await addDoc(collection(db, 'begehungen'), {
                ...preparedData,
                inspectorId: user.uid,
                inspectorName: user.displayName || 'Unbekannt',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
            toast({ title: 'Begehung erstellt', description: 'Sie können nun Prüfpunkte hinzufügen.' });
            router.push(`/dashboard/begehungen/${docRef.id}`);
        }
    } catch (error) {
        console.error(error);
        toast({ variant: 'destructive', title: 'Fehler', description: 'Die Begehung konnte nicht gespeichert werden.' });
    }
    
    setIsSaving(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleMainFormSubmit)} className="space-y-6">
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
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? format(field.value, 'PPP', { locale }) : <span>Datum auswählen</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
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
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Prüfpunkte</h2>
          <div className="space-y-4">
            {fields.map((field, index) => (
              <PunktFormCard
                key={field.id}
                index={index}
                onRemove={() => remove(index)}
              />
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => append({ id: `temp-${uuidv4()}`, description: 'Neuer Prüfpunkt', status: 'OK', photoUrls: [], massnahmen: [] })}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Prüfpunkt hinzufügen
          </Button>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Änderungen speichern' : 'Begehung erstellen'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
