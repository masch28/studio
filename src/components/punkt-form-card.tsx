
'use client';

import { useFormContext, useFieldArray, useWatch } from 'react-hook-form';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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

interface PunktFormCardProps {
  form: any;
  index: number;
  onRemove: () => void;
}

export function PunktFormCard({ form, index, onRemove }: PunktFormCardProps) {
    const { control } = form;
    const { fields, append, remove: removeMassnahme } = useFieldArray({
        control,
        name: `punkte.${index}.massnahmen`,
    });

    const [people, setPeople] = useState<Person[]>([]);
    
    useEffect(() => {
        getAllPeople().then(setPeople);
    }, []);

    const handlePhotoUrlsChange = (urls: string[]) => {
        form.setValue(`punkte.${index}.photoUrls`, urls, { shouldValidate: true });
    };

    const currentPhotoUrls = form.watch(`punkte.${index}.photoUrls`) || [];
    const currentStatus = useWatch({
        control,
        name: `punkte.${index}.status`,
    });

    return (
        <Card className="bg-muted/30">
            <CardHeader className="flex flex-row items-center justify-between py-4">
                 <h3 className="font-semibold">Prüfpunkt #{index + 1}</h3>
                 <Button type="button" variant="ghost" size="icon" onClick={onRemove} className="h-7 w-7 text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                 </Button>
            </CardHeader>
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
                                     <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="absolute top-1 right-1 h-6 w-6 text-muted-foreground hover:text-destructive"
                                        onClick={() => removeMassnahme(massnahmeIndex)}
                                        >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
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
                                onClick={() => append({ description: '', responsiblePerson: '', dueDate: new Date() })}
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
                                   onUrlsChange={handlePhotoUrlsChange}
                                   initialUrls={currentPhotoUrls}
                               />
                            </FormControl>
                             <FormMessage />
                        </FormItem>
                    )}
                />
            </CardContent>
        </Card>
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
