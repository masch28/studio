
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
import type { CertificateTypeObject, CertificateTypeFormData } from '@/lib/types';
import { getAllCertificateTypes, addCertificateTypeAction, updateCertificateTypeAction, deleteCertificateTypeAction } from '@/lib/actions';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Textarea } from './ui/textarea';

const certificateTypeFormSchema = z.object({
  name: z.string().min(1, 'Type name is required.'),
  description: z.string().optional(),
});
type CertificateTypeFormValues = z.infer<typeof certificateTypeFormSchema>;

export function CertificateTypesSettings() {
  const { i18n } = useI18n();
  const { toast } = useToast();
  const [types, setTypes] = useState<CertificateTypeObject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingType, setEditingType] = useState<CertificateTypeObject | null>(null);
  const [deletingType, setDeletingType] = useState<CertificateTypeObject | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchTypes = useCallback(async () => {
    setIsLoading(true);
    const data = await getAllCertificateTypes();
    data.sort((a, b) => a.name.localeCompare(b.name));
    setTypes(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  const form = useForm<CertificateTypeFormValues>({
    resolver: zodResolver(certificateTypeFormSchema),
    defaultValues: { name: '', description: '' },
  });

  const handleAddNew = () => {
    setEditingType(null);
    form.reset({ name: '', description: '' });
    setIsFormOpen(true);
  };

  const handleEdit = (type: CertificateTypeObject) => {
    setEditingType(type);
    form.reset({ name: type.name, description: type.description });
    setIsFormOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingType) return;
    startTransition(async () => {
        const result = await deleteCertificateTypeAction(deletingType.id);
        if (result.success) {
            toast({ title: "Zertifikatstyp gelöscht" });
            fetchTypes();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
        setDeletingType(null);
    });
  }

  const onSubmit = (values: CertificateTypeFormValues) => {
    startTransition(async () => {
      const action = editingType
        ? updateCertificateTypeAction.bind(null, editingType.id, values)
        : addCertificateTypeAction.bind(null, values);
      
      const result = await action();
      if (result.success) {
        toast({ title: "Zertifikatstyp gespeichert" });
        fetchTypes();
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
                    <CardTitle>Zertifikatstypen verwalten</CardTitle>
                </div>
                 <div className="flex items-center gap-2 pl-4">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleAddNew}>
                                    <PlusCircle className="h-4 w-4" />
                                    <span className="sr-only">Neuen Zertifikatstyp hinzufügen</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Neuen Zertifikatstyp hinzufügen</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                 </div>
             </div>
            <CardDescription className="pt-2">Fügen Sie Zertifikatstypen hinzu oder bearbeiten Sie sie.</CardDescription>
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
                        <TableHead>Name</TableHead>
                        <TableHead>Bedeutung</TableHead>
                        <TableHead className="text-right">{i18n.actions}</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {types.length > 0 ? (
                        types.map((type) => (
                        <TableRow key={type.id}>
                            <TableCell className="font-medium">{type.name}</TableCell>
                             <TableCell>{type.description}</TableCell>
                            <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(type)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeletingType(type)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={3} className="text-center h-24">
                            Keine Zertifikatstypen gefunden.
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
            <DialogTitle>{editingType ? 'Zertifikatstyp bearbeiten' : 'Neuen Zertifikatstyp hinzufügen'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4 px-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="z.B. ISO 9001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bedeutung</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Beschreibung des Zertifikats" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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

       <AlertDialog open={!!deletingType} onOpenChange={(open) => !open && setDeletingType(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              Diese Aktion kann nicht rückgängig gemacht werden. Sind Sie sicher, dass Sie den Zertifikatstyp "{deletingType?.name}" löschen möchten?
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
