
'use client';

import { useFormContext, useFieldArray, useWatch } from 'react-hook-form';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Trash2 } from 'lucide-react';
import { PhotoUpload } from './photo-upload';

interface PunktFormCardProps {
  form: any;
  index: number;
  onRemove: () => void;
}

export function PunktFormCard({ form, index, onRemove }: PunktFormCardProps) {
    const { control } = form;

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

    