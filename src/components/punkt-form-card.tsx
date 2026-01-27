
'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Trash2, Info } from 'lucide-react';
import { PhotoUpload } from './photo-upload';

interface PunktFormCardProps {
  index: number;
  onRemove: () => void;
}

export function PunktFormCard({ index, onRemove }: PunktFormCardProps) {
  const { control } = useFormContext(); // Get control from parent <Form>

  const currentStatus = useWatch({ control, name: `punkte.${index}.status` });

  return (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-3">
                <span className="font-semibold truncate flex-1 text-left">Punkt #{index + 1}</span>
            </div>
             <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onRemove}>
                <Trash2 className="h-4 w-4 text-destructive" />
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
                    <div className="text-sm text-muted-foreground p-2 bg-muted/50 rounded-md flex items-start gap-2">
                        <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>
                            Korrekturmaßnahmen können nach dem Speichern auf der Detailseite der Begehung hinzugefügt werden.
                        </span>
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
        </CardContent>
    </Card>
  );
}

