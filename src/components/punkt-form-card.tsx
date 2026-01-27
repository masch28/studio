'use client';

import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Trash2, PlusCircle, CalendarIcon } from 'lucide-react';
import { PhotoUpload } from './photo-upload';
import { Separator } from './ui/separator';
import { getAllPeople } from '@/lib/actions';
import { Person } from '@/lib/types';
import React, { useState, useEffect } from 'react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { AccordionItem, AccordionTrigger, AccordionContent } from './ui/accordion';
import { CheckCircle, AlertTriangle } from 'lucide-react';

interface PunktFormCardProps {
  index: number;
  onRemove: () => void;
}

export function PunktFormCard({ index, onRemove }: PunktFormCardProps) {
  const { control } = useFormContext(); // Get control from parent <Form>
  const [people, setPeople] = useState<Person[]>([]);

  const { fields, append, remove: removeMassnahme } = useFieldArray({
    control,
    name: `punkte.${index}.massnahmen`,
  });

  useEffect(() => {
    getAllPeople().then(setPeople);
  }, []);

  const currentStatus = useWatch({ control, name: `punkte.${index}.status` });
  const currentDescription = useWatch({ control, name: `punkte.${index}.description` });

  return (
    <AccordionItem value={`punkt-${index}`}>
      <Card className="bg-muted/30">
        <AccordionTrigger className="w-full p-4 hover:no-underline">
          <div className="flex items-center gap-3 w-full pr-4">
            {currentStatus === 'OK' ? <CheckCircle className="h-5 w-5 text-green-500" /> : <AlertTriangle className="h-5 w-5 text-destructive" />}
            <span className="font-semibold truncate flex-1 text-left">Punkt #{index + 1}: {currentDescription || 'Neuer Prüfpunkt'}</span>
            <span className="text-sm text-muted-foreground ml-auto">{currentStatus}</span>
          </div>
        </AccordionTrigger>
        <AccordionContent>
            <div className="space-y-4">
                <CardContent className="space-y-4">
                    <FormField
                        control={control}
                        name={`punkte.${index}.description`}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Beschreibung</FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Beschreiben Sie den Prüfpunkt..." {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={control}
                        name={`punkte.${index}.status`}
                        render={({ field }) => (
                            <FormItem className="space-y-3">
                            <FormLabel>Status</FormLabel>
                            <FormControl>
                                <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="flex space-x-4"
                                >
                                <FormItem className="flex items-center space-x-2 space-y-0">
                                    <FormControl>
                                    <RadioGroupItem value="OK" />
                                    </FormControl>
                                    <FormLabel className="font-normal">OK</FormLabel>
                                </FormItem>
                                <FormItem className="flex items-center space-x-2 space-y-0">
                                    <FormControl>
                                    <RadioGroupItem value="Nicht OK" />
                                    </FormControl>
                                    <FormLabel className="font-normal">Nicht OK</FormLabel>
                                </FormItem>
                                </RadioGroup>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    {currentStatus === 'Nicht OK' && (
                        <div className="space-y-4 p-4 border bg-background rounded-md">
                            <FormField
                                control={control}
                                name={`punkte.${index}.bemerkung`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Bemerkung (Warum "Nicht OK"?)</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="z.B. Defekt, Verschmutzung, Sicherheitsrisiko..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Separator />
                            <div>
                                <h4 className="font-medium mb-2">Maßnahmen</h4>
                                {fields.map((field, massnahmeIndex) => (
                                    <div key={field.id} className="relative space-y-2 border p-3 rounded-md mb-2 bg-background/50">
                                        <div className="flex justify-between items-center">
                                            <p className="text-xs font-semibold text-muted-foreground">Maßnahme #{massnahmeIndex + 1}</p>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                                onClick={() => removeMassnahme(massnahmeIndex)}
                                                >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                        <FormField
                                            control={control}
                                            name={`punkte.${index}.massnahmen.${massnahmeIndex}.description`}
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-xs">Beschreibung der Maßnahme</FormLabel>
                                                    <FormControl>
                                                        <Textarea placeholder="z.B. Desinfektionsmittel auffüllen" {...field} className="text-sm" />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <div className="grid grid-cols-2 gap-2">
                                            <FormField
                                                control={control}
                                                name={`punkte.${index}.massnahmen.${massnahmeIndex}.responsiblePerson`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-xs">Verantwortlicher</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Person auswählen" />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {people.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={control}
                                                name={`punkte.${index}.massnahmen.${massnahmeIndex}.dueDate`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-xs">Fällig bis</FormLabel>
                                                        <DatePickerField field={field} />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => append({ description: '', responsiblePerson: '', dueDate: new Date() } as any)}
                                    >
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Maßnahme hinzufügen
                                </Button>
                            </div>
                        </div>
                    )}
                    <FormField
                        control={control}
                        name={`punkte.${index}.photoUrls`}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Fotos</FormLabel>
                                <FormControl>
                                <PhotoUpload
                                    onUrlsChange={field.onChange}
                                    initialUrls={field.value}
                                />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="ghost" onClick={onRemove} className="text-destructive hover:text-destructive">
                             <Trash2 className="h-4 w-4 mr-2" />
                            Entfernen
                        </Button>
                    </div>
                </CardContent>
            </div>
        </AccordionContent>
      </Card>
    </AccordionItem>
  );
}

function DatePickerField({ field }: { field: any }) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  return (
    <Popover>
        <PopoverTrigger asChild>
            <FormControl>
            <Button
                variant={"outline"}
                className={cn(
                "w-full pl-3 text-left font-normal",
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
            initialFocus
            />
        </PopoverContent>
    </Popover>
  );
}
