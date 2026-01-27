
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
import type { InspectionMethodObject } from '@/lib/types';
import { getAllInspectionMethods, addInspectionMethodAction, updateInspectionMethodAction, deleteInspectionMethodAction } from '@/lib/actions';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const inspectionMethodFormSchema = z.object({
  name: z.string().min(1, 'Method name is required.'),
});
type InspectionMethodFormValues = z.infer<typeof inspectionMethodFormSchema>;

export function InspectionMethodsSettings() {
  const { i18n } = useI18n();
  const { toast } = useToast();
  const [methods, setMethods] = useState<InspectionMethodObject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<InspectionMethodObject | null>(null);
  const [deletingMethod, setDeletingMethod] = useState<InspectionMethodObject | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchMethods = useCallback(async () => {
    setIsLoading(true);
    const data = await getAllInspectionMethods();
    data.sort((a, b) => a.name.localeCompare(b.name));
    setMethods(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchMethods();
  }, [fetchMethods]);

  const form = useForm<InspectionMethodFormValues>({
    resolver: zodResolver(inspectionMethodFormSchema),
    defaultValues: { name: '' },
  });

  const handleAddNew = () => {
    setEditingMethod(null);
    form.reset({ name: '' });
    setIsFormOpen(true);
  };

  const handleEdit = (method: InspectionMethodObject) => {
    setEditingMethod(method);
    form.reset({ name: method.name });
    setIsFormOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingMethod) return;
    startTransition(async () => {
        const result = await deleteInspectionMethodAction(deletingMethod.id);
        if (result.success) {
            toast({ title: "Prüfart gelöscht" });
            fetchMethods();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
        setDeletingMethod(null);
    });
  }

  const onSubmit = (values: InspectionMethodFormValues) => {
    startTransition(async () => {
      const action = editingMethod
        ? updateInspectionMethodAction.bind(null, editingMethod.id, values.name)
        : addInspectionMethodAction.bind(null, values.name);
      
      const result = await action();
      if (result.success) {
        toast({ title: "Prüfart gespeichert" });
        fetchMethods();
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
                    <CardTitle>Prüfarten verwalten</CardTitle>
                </div>
                 <div className="flex items-center gap-2 pl-4">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleAddNew}>
                                    <PlusCircle className="h-4 w-4" />
                                    <span className="sr-only">Neue Prüfart hinzufügen</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Neue Prüfart hinzufügen</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                 </div>
             </div>
            <CardDescription className="pt-2">Fügen Sie Prüfarten für prüfpflichtige Anlagen hinzu oder bearbeiten Sie sie.</CardDescription>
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
                        <TableHead className="text-right">{i18n.actions}</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {methods.length > 0 ? (
                        methods.map((method) => (
                        <TableRow key={method.id}>
                            <TableCell className="font-medium">{method.name}</TableCell>
                            <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(method)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeletingMethod(method)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={2} className="text-center h-24">
                            Keine Prüfarten gefunden.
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
            <DialogTitle>{editingMethod ? 'Prüfart bearbeiten' : 'Neue Prüfart hinzufügen'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4 px-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bezeichnung *</FormLabel>
                    <FormControl>
                      <Input placeholder="z.B. UVV" {...field} />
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

       <AlertDialog open={!!deletingMethod} onOpenChange={(open) => !open && setDeletingMethod(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              Diese Aktion kann nicht rückgängig gemacht werden. Sind Sie sicher, dass Sie die Prüfart "{deletingMethod?.name}" löschen möchten?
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
