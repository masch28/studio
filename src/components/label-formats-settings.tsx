
'use client';

import { useState, useEffect, useCallback, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, Pencil } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { LabelFormat, LabelFormatFormData } from '@/lib/types';
import { getAllLabelFormats, addLabelFormatAction, updateLabelFormatAction, deleteLabelFormatAction, toggleLabelFormatActiveAction } from '@/lib/actions';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Switch } from './ui/switch';

const labelFormatSchema = z.object({
  name: z.string().min(1, 'Format name is required.'),
  length: z.coerce.number().positive('Length must be a positive number.'),
  height: z.coerce.number().positive('Height must be a positive number.'),
});
type LabelFormatFormValues = z.infer<typeof labelFormatSchema>;

export function LabelFormatsSettings() {
  const { i18n } = useI18n();
  const { toast } = useToast();
  const [formats, setFormats] = useState<LabelFormat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingFormat, setEditingFormat] = useState<LabelFormat | null>(null);
  const [deletingFormat, setDeletingFormat] = useState<LabelFormat | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchFormats = useCallback(async () => {
    setIsLoading(true);
    const data = await getAllLabelFormats();
    data.sort((a, b) => a.name.localeCompare(b.name));
    setFormats(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchFormats();
  }, [fetchFormats]);

  const form = useForm<LabelFormatFormValues>({
    resolver: zodResolver(labelFormatSchema),
    defaultValues: { name: '', length: 0, height: 0 },
  });

  const handleAddNew = () => {
    setEditingFormat(null);
    form.reset({ name: '', length: 0, height: 0 });
    setIsFormOpen(true);
  };

  const handleEdit = (format: LabelFormat) => {
    setEditingFormat(format);
    form.reset({ name: format.name, length: format.length, height: format.height });
    setIsFormOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingFormat) return;
    startTransition(async () => {
        const result = await deleteLabelFormatAction(deletingFormat.id);
        if (result.success) {
            toast({ title: "Etikettenformat gelöscht" });
            fetchFormats();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
        setDeletingFormat(null);
    });
  }
  
  const handleToggleActive = (id: string, isActive: boolean) => {
    startTransition(async () => {
        const result = await toggleLabelFormatActiveAction(id, isActive);
        if (result.success) {
            toast({ title: `Format ${isActive ? 'aktiviert' : 'deaktiviert'}` });
            fetchFormats();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
    });
  }

  const onSubmit = (values: LabelFormatFormValues) => {
    startTransition(async () => {
      const action = editingFormat
        ? updateLabelFormatAction.bind(null, editingFormat.id, values)
        : addLabelFormatAction.bind(null, values);
      
      const result = await action();
      if (result.success) {
        toast({ title: "Etikettenformat gespeichert" });
        fetchFormats();
        setIsFormOpen(false);
      } else {
        toast({ variant: 'destructive', title: i18n.error, description: result.message });
      }
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
             <div className="flex items-center justify-between">
                <div className="flex-1 text-left">
                    <CardTitle>Etikettenformate</CardTitle>
                </div>
                 <div className="flex items-center gap-2 pl-4">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleAddNew}>
                                    <PlusCircle className="h-4 w-4" />
                                    <span className="sr-only">Neues Format hinzufügen</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Neues Format hinzufügen</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                 </div>
            </div>
            <CardDescription className="pt-2">Fügen Sie Standard-Etikettenformate für den Rechner hinzu oder bearbeiten Sie sie.</CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="flex justify-center items-center h-24">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            ) : (
                <div className="border rounded-md">
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead className="w-[100px]">Aktiv</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Länge (mm)</TableHead>
                        <TableHead>Höhe (mm)</TableHead>
                        <TableHead className="text-right">{i18n.actions}</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {formats.length > 0 ? (
                        formats.map((format) => (
                        <TableRow key={format.id}>
                            <TableCell>
                                <Switch
                                    checked={format.isActive}
                                    onCheckedChange={(checked) => handleToggleActive(format.id, checked)}
                                    disabled={isPending}
                                />
                            </TableCell>
                            <TableCell className="font-medium">{format.name}</TableCell>
                            <TableCell>{format.length}</TableCell>
                            <TableCell>{format.height}</TableCell>
                            <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(format)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeletingFormat(format)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">
                            Keine Etikettenformate gefunden.
                        </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
                </div>
            )}
        </CardContent>
      </Card>
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingFormat ? 'Etikettenformat bearbeiten' : 'Neues Etikettenformat hinzufügen'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4 px-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Formatbezeichnung *</FormLabel>
                    <FormControl>
                      <Input placeholder="z.B. 190mm x 51mm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <div className="grid grid-cols-2 gap-4">
                    <FormField
                    control={form.control}
                    name="length"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Länge (in mm) *</FormLabel>
                        <FormControl>
                        <Input type="number" step="any" placeholder="z.B. 190" {...field} value={field.value || ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Höhe (in mm) *</FormLabel>
                        <FormControl>
                        <Input type="number" step="any" placeholder="z.B. 51" {...field} value={field.value || ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
               </div>
              <DialogFooter className="pt-2">
                <DialogClose asChild>
                  <Button type="button" variant="outline">{i18n.cancel}</Button>
                </DialogClose>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {i18n.save}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={!!deletingFormat} onOpenChange={(open) => !open && setDeletingFormat(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              Diese Aktion kann nicht rückgängig gemacht werden. Möchten Sie das Format "{deletingFormat?.name}" wirklich löschen?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>{i18n.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} disabled={isPending} className="bg-destructive hover:bg-destructive/90">
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : i18n.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
