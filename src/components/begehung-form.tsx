
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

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
import { createBegehungAction, updateBegehungAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PunktFormCard } from './punkt-form-card';
import { useFirebaseApp } from '@/firebase';
import { Begehung } from '@/lib/types';
import { Accordion } from '@/components/ui/accordion';

const begehungFormSchema = z.object({
  title: z.string().min(1, 'Title is required.'),
  date: z.date({ required_error: 'Date is required.' }),
  participants: z.string().optional(),
});

type BegehungFormValues = z.infer<typeof begehungFormSchema>;

interface BegehungFormProps {
  begehung?: Begehung;
}

export function BegehungForm({ begehung: initialBegehung }: BegehungFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const router = useRouter();
  const app = useFirebaseApp(); 

  const [begehung, setBegehung] = useState<Begehung | undefined>(initialBegehung);
  const [isSaving, setIsSaving] = useState(false);

  const isEditMode = !!begehung;

  const form = useForm<BegehungFormValues>({
    resolver: zodResolver(begehungFormSchema),
    defaultValues: {
      title: '',
      date: new Date(),
      participants: '',
    },
  });
  
  useEffect(() => {
      if (begehung) {
          form.reset({
              title: begehung.title,
              date: new Date(begehung.date),
              participants: begehung.participants?.join(', ') || '',
          })
      }
  }, [begehung, form]);
  
  const handleMainFormSubmit = async (values: BegehungFormValues) => {
      setIsSaving(true);
      if (isEditMode) {
          const result = await updateBegehungAction(begehung.id, values as any);
          if (result.success) {
            toast({ title: 'Begehung aktualisiert', description: 'Die Stammdaten wurden gespeichert.' });
            const updatedBegehung = await result.begehung;
            setBegehung(updatedBegehung);
          } else {
            toast({ variant: 'destructive', title: 'Fehler', description: result.message });
          }
      } else {
          const result = await createBegehungAction(values as any);
           if (result.success) {
                toast({ title: 'Begehung erstellt', description: 'Sie können nun Prüfpunkte hinzufügen.' });
                const newBegehung = await result.begehung;
                setBegehung(newBegehung);
                router.replace(`/dashboard/begehungen/${newBegehung.id}/edit`, { scroll: false });
           } else {
                toast({ variant: 'destructive', title: 'Fehler', description: result.message });
           }
      }
      setIsSaving(false);
  }
  
  if (!app) {
    return (
        <div className="flex h-full w-full items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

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
             <div className="flex justify-end">
                <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isEditMode ? 'Stammdaten speichern' : 'Begehung anlegen'}
                </Button>
            </div>
          </CardContent>
        </Card>

        {isEditMode && (
          <div className="space-y-4">
              <h2 className="text-xl font-semibold">Prüfpunkte</h2>
               <Accordion type="multiple" className="w-full space-y-4">
                {(begehung.punkte || []).map((punkt, index) => (
                    <PunktFormCard
                        key={punkt.id || `new-${index}`}
                        begehungId={begehung.id}
                        punkt={punkt}
                        onUpdate={(updatedPunkt) => {
                            const newPunkte = [...(begehung.punkte || [])];
                            newPunkte[index] = updatedPunkt;
                            setBegehung({...begehung, punkte: newPunkte});
                        }}
                         onRemove={async () => {
                            // Implement remove logic in actions.ts if needed
                            const newPunkte = (begehung.punkte || []).filter((_, i) => i !== index);
                            setBegehung({...begehung, punkte: newPunkte});
                        }}
                    />
                ))}
              </Accordion>
               <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const newPunkte = [...(begehung.punkte || []), {description: '', status: 'OK'}];
                    setBegehung({...begehung, punkte: newPunkte});
                  }}
              >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Prüfpunkt hinzufügen
              </Button>
          </div>
        )}
      </form>
    </Form>
  );
}
