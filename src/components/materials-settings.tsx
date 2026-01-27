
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
import type { Material, MaterialFormData } from '@/lib/types';
import { getAllMaterials, addMaterialAction, updateMaterialAction, deleteMaterialAction, toggleMaterialActiveAction } from '@/lib/actions';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Switch } from './ui/switch';

const materialFormSchema = z.object({
  name: z.string().min(1, 'Material name is required.'),
  thickness: z.coerce.number().positive('Thickness must be a positive number.'),
});
type MaterialFormValues = z.infer<typeof materialFormSchema>;

export function MaterialsSettings() {
  const { i18n } = useI18n();
  const { toast } = useToast();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [deletingMaterial, setDeletingMaterial] = useState<Material | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchMaterials = useCallback(async () => {
    setIsLoading(true);
    const data = await getAllMaterials();
    data.sort((a, b) => a.name.localeCompare(b.name));
    setMaterials(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  const form = useForm<MaterialFormValues>({
    resolver: zodResolver(materialFormSchema),
    defaultValues: { name: '', thickness: 0 },
  });

  const handleAddNew = () => {
    setEditingMaterial(null);
    form.reset({ name: '', thickness: 0 });
    setIsFormOpen(true);
  };

  const handleEdit = (material: Material) => {
    setEditingMaterial(material);
    form.reset({ name: material.name, thickness: material.thickness });
    setIsFormOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingMaterial) return;
    startTransition(async () => {
        const result = await deleteMaterialAction(deletingMaterial.id);
        if (result.success) {
            toast({ title: "Material gelöscht" });
            fetchMaterials();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
        setDeletingMaterial(null);
    });
  }

  const handleToggleActive = (id: string, isActive: boolean) => {
    startTransition(async () => {
        const result = await toggleMaterialActiveAction(id, isActive);
        if (result.success) {
            toast({ title: `Material ${isActive ? 'aktiviert' : 'deaktiviert'}` });
            fetchMaterials();
        } else {
            toast({ variant: 'destructive', title: i18n.error, description: result.message });
        }
    });
  }

  const onSubmit = (values: MaterialFormValues) => {
    startTransition(async () => {
      const action = editingMaterial
        ? updateMaterialAction.bind(null, editingMaterial.id, values)
        : addMaterialAction.bind(null, values);
      
      const result = await action();
      if (result.success) {
        toast({ title: "Material gespeichert" });
        fetchMaterials();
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
                    <CardTitle>Materialien</CardTitle>
                </div>
                 <div className="flex items-center gap-2 pl-4">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleAddNew}>
                                    <PlusCircle className="h-4 w-4" />
                                    <span className="sr-only">Neues Material hinzufügen</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Neues Material hinzufügen</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </div>
            <CardDescription className="pt-2">Fügen Sie Materialien für den Etikettenrechner hinzu oder bearbeiten Sie sie.</CardDescription>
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
                        <TableHead>Dicke (mm)</TableHead>
                        <TableHead className="text-right">{i18n.actions}</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {materials.length > 0 ? (
                        materials.map((material) => (
                        <TableRow key={material.id}>
                            <TableCell>
                                <Switch
                                    checked={material.isActive}
                                    onCheckedChange={(checked) => handleToggleActive(material.id, checked)}
                                    disabled={isPending}
                                />
                            </TableCell>
                            <TableCell className="font-medium">{material.name}</TableCell>
                            <TableCell>{material.thickness}</TableCell>
                            <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(material)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeletingMaterial(material)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            Keine Materialien gefunden.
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
            <DialogTitle>{editingMaterial ? 'Material bearbeiten' : 'Neues Material hinzufügen'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4 px-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Materialname *</FormLabel>
                    <FormControl>
                      <Input placeholder="z.B. Standardpapier" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="thickness"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dicke (in mm) *</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.001" placeholder="z.B. 0.044" {...field} value={field.value || ''} />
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

      <AlertDialog open={!!deletingMaterial} onOpenChange={(open) => !open && setDeletingMaterial(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              Diese Aktion kann nicht rückgängig gemacht werden. Möchten Sie das Material "{deletingMaterial?.name}" wirklich löschen?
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
