'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Begehung, BegehungFormData } from '@/lib/types';
import { createBegehungAction, updateBegehungAction } from '@/lib/actions';

const begehungFormSchema = z.object({
  title: z.string().min(1, 'Titel ist erforderlich.'),
  date: z.date({ required_error: 'Datum ist erforderlich.' }),
  participants: z.string().optional(),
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
      });
    } else {
      form.reset({
        title: '',
        date: new Date(),
        participants: '',
      });
    }
  }, [begehung, form]);

  const handleMainFormSubmit = async (values: BegehungFormValues) => {
    setIsSaving(true);
    
    const action = isEditMode
      ? updateBegehungAction.bind(null, begehung.id, values)
      : createBegehungAction.bind(null, values);
      
    const result = await action();

    if (result.success && result.id) {
      toast({ title: isEditMode ? 'Begehung aktualisiert' : 'Begehung erstellt', description: 'Die Daten wurden erfolgreich gespeichert.' });
      router.push(`/dashboard/begehungen/${result.id}`);
    } else {
      toast({ variant: 'destructive', title: 'Fehler', description: result.message || 'Die Begehung konnte nicht gespeichert werden.' });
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
