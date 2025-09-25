
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Trash2, Loader2 } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';
import { deleteAuditAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { DropdownMenuItem } from './ui/dropdown-menu';

interface DeleteAuditButtonProps {
  auditId: string;
  redirectOnDelete?: boolean;
  onSuccess?: () => void;
  asMenuItem?: boolean;
}

export function DeleteAuditButton({ auditId, redirectOnDelete = false, onSuccess, asMenuItem = false }: DeleteAuditButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();

  const handleDelete = async () => {
    setIsSubmitting(true);
    const result = await deleteAuditAction(auditId);
    if (result.success) {
      toast({
        title: 'Prüfung gelöscht',
        description: 'Die Prüfung wurde erfolgreich entfernt.',
      });
      onSuccess?.();
      if (redirectOnDelete) {
        router.push('/dashboard/audits');
      }
    } else {
      toast({
        variant: 'destructive',
        title: 'Fehler',
        description: result.message || 'Die Prüfung konnte nicht gelöscht werden.',
      });
    }
    setIsSubmitting(false);
    setIsDialogOpen(false);
  };
  
  const triggerContent = (
    <>
        <Trash2 className="mr-2 h-4 w-4" />
        <span>{i18n.delete}</span>
    </>
  );

  if (asMenuItem) {
    return (
      <>
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }} className="text-destructive focus:bg-destructive/10">
          {triggerContent}
        </DropdownMenuItem>
        <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
              <AlertDialogDescription>
                Diese Aktion kann nicht rückgängig gemacht werden. Dadurch wird diese geplante Prüfung dauerhaft gelöscht.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isSubmitting}>{i18n.cancel}</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {i18n.continue}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setIsDialogOpen(true)} disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
        {i18n.delete}
      </Button>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
                Diese Aktion kann nicht rückgängig gemacht werden. Dadurch wird diese geplante Prüfung dauerhaft gelöscht.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>{i18n.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {i18n.continue}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
