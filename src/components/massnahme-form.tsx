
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
import { getAllPeople } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { Person, Punkt, Begehung } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

const massnahmeFormSchema = z.object({
  description: z.string().min(1, 'Description is required.'),
  responsiblePerson: z.string().min(1, 'Responsible person is required.'),
  dueDate: z.date({ required_error: 'Due date is required.' }),
});

type MassnahmeFormValues = z.infer<typeof massnahmeFormSchema>;

interface MassnahmeFormProps {
  punkt: Punkt;
  begehung: Begehung;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function MassnahmeForm({ punkt, begehung, open, onOpenChange, onSuccess }: MassnahmeFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  const [people, setPeople] = useState<Person[]>([]);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [dateInputValue, setDateInputValue] = useState('');

  const form = useForm<MassnahmeFormValues>({
    resolver: zodResolver(massnahmeFormSchema),
    defaultValues: {
      description: '',
      responsiblePerson: '',
      dueDate: new Date(),
    },
  });

  useEffect(() => {
    async function fetchData() {
        const peopleData = await getAllPeople();
        setPeople(peopleData);
    }
    if (open) {
      fetchData();
      const initialDate = new Date();
      form.reset({
        description: '',
        responsiblePerson: '',
        dueDate: initialDate,
      });
      setSelectedDate(initialDate);
      setDateInputValue(format(initialDate, dateFormat));
    }
  }, [open, form, dateFormat]);
  
  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
      let value = e.target.value.replace(/[^0-9]/g, '');

      if (language === 'de') {
          if (value.length > 2 && value.length <= 4) {
              value = `${value.slice(0, 2)}.${value.slice(2)}`;
          } else if (value.length > 4) {
              value = `${value.slice(0, 2)}.${value.slice(2, 4)}.${value.slice(4, 8)}`;
          }
      } else { // en-US
          if (value.length > 2 && value.length <= 4) {
              value = `${value.slice(0, 2)}/${value.slice(2)}`;
          } else if (value.length > 4) {
              value = `${value.slice(0, 2)}/${value.slice(2, 4)}.${value.slice(4, 8)}`;
          }
      }

      setDateInputValue(value.slice(0, 10));

      const parsedDate = parse(value, dateFormat, new Date());
      if (isValid(parsedDate) && value.length === 10) {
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
    } else {
        setDateInputValue(rawValue);
    }
  };


  const onSubmit = async (values: MassnahmeFormValues) => {
    // Here you would call a server action to save the Maßnahme
    // For now, we'll just log it and close the dialog
    console.log({
        begehungId: begehung.id,
        punktId: punkt.id,
        ...values,
    });
    
    toast({
        title: "Maßnahme erstellt (Simuliert)",
        description: "Die Maßnahme wurde erfolgreich angelegt.",
    });
    onSuccess?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Neue Maßnahme für Prüfpunkt</DialogTitle>
          <DialogDescription>
            Definieren Sie eine korrektive Maßnahme für die festgestellte Abweichung.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Form {...form}>
            <form id="massnahme-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Beschreibung der Maßnahme *</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Beschreiben Sie, was zu tun ist..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="responsiblePerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Verantwortlicher *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Person auswählen" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {people.map(person => (
                            <SelectItem key={person.id} value={person.name}>{person.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Fällig bis *</FormLabel>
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
                            <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Kalender öffnen">
                              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </PopoverTrigger>
                        </div>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => {
                                field.onChange(date);
                                if (date) {
                                  setSelectedDate(date);
                                  setDateInputValue(format(date, dateFormat));
                                } else {
                                  setSelectedDate(undefined);
                                  setDateInputValue('');
                                }
                                setDatePickerOpen(false);
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </form>
          </Form>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">{i18n.cancel}</Button>
          </DialogClose>
          <Button type="submit" form="massnahme-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Maßnahme erstellen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
