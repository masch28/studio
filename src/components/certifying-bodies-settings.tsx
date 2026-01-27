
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
import type { CertifyingBody } from '@/lib/types';
import { getAllCertifyingBodies, addCertifyingBodyAction, updateCertifyingBodyAction, deleteCertifyingBodyAction } from '@/lib/actions';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const certifyingBodyFormSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
});
type CertifyingBodyFormValues = z.infer<typeof certifyingBodyFormSchema>;

export function CertifyingBodiesSettings() {
  const { i18n } = useI18n();
  const { toast } = useToast();
  const [bodies, setBodies] = useState<CertifyingBody[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBody, setEditingBody] = useState<CertifyingBody | null>(null);
  const [deletingBody, setDeletingBody] = useState<CertifyingBody | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchBodies = useCallback(async () => {
    setIsLoading(true);
    const data = await getAllCertifyingBodies();
    data.sort((a, b) => a.name.localeCompare(b.name));
    setBodies(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchBodies();
  }, [fetchBodies]);

  const form = useForm<CertifyingBodyFormValues>({
    resolver: zodResolver(certifyingBodyFormSchema),
    defaultValues: { name: '' },
  });

  const handleAddNew = () => {
    setEditingBody(null);
    form.reset({ name: '' });
    setIsFormOpen(true);
  };

  const handleEdit = (body: CertifyingBody) => {
    setEditingBody(body);
    form.reset({ name: body.name });
    setIsFormOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingBody) return;
    startTransition(async () => {
        const result = await deleteCertifyingBodyAction(deletingBody.id);
        if (result.success) {
            toast({ title: "Zertifizierer gelöscht" });
            fetchBodies();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
        setDeletingBody(null);
    });
  }

  const onSubmit = (values: CertifyingBodyFormValues) => {
    startTransition(async () => {
      const action = editingBody
        ? updateCertifyingBodyAction.bind(null, editingBody.id, values.name)
        : addCertifyingBodyAction.bind(null, values.name);
      
      const result = await action();
      if (result.success) {
        toast({ title: "Zertifizierer gespeichert" });
        fetchBodies();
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
                    <CardTitle>Zertifizierer verwalten</CardTitle>
                </div>
                 <div className="flex items-center gap-2 pl-4">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleAddNew}>
                                    <PlusCircle className="h-4 w-4" />
                                    <span className="sr-only">Neuen Zertifizierer hinzufügen</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Neuen Zertifizierer hinzufügen</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                 </div>
             </div>
            <CardDescription className="pt-2">Fügen Sie Zertifizierer hinzu oder bearbeiten Sie sie.</CardDescription>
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
                    {bodies.length > 0 ? (
                        bodies.map((body) => (
                        <TableRow key={body.id}>
                            <TableCell className="font-medium">{body.name}</TableCell>
                            <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(body)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeletingBody(body)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={2} className="text-center h-24">
                            Keine Zertifizierer gefunden.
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
            <DialogTitle>{editingBody ? 'Zertifizierer bearbeiten' : 'Neuen Zertifizierer hinzufügen'}</DialogTitle>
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
                      <Input placeholder="z.B. TÜV SÜD" {...field} />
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

       <AlertDialog open={!!deletingBody} onOpenChange={(open) => !open && setDeletingBody(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              Diese Aktion kann nicht rückgängig gemacht werden. Sind Sie sicher, dass Sie "{deletingBody?.name}" löschen möchten?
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
