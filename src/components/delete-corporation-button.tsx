
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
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
import { deleteCorporationAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/use-i18n';

export function DeleteServiceProviderButton({ corporationId, redirectOnDelete = false }: { corporationId: string, redirectOnDelete?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();

  const handleDelete = async () => {
    const result = await deleteCorporationAction(corporationId);
    if (result.success) {
      toast({
        title: i18n.corporationDeleted,
        description: i18n.corporationDeletedMessage,
      });
       if (redirectOnDelete) {
        router.push('/dashboard/service-providers');
      }
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.deleteCorporationError,
      });
    }
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button variant="destructive" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Trash2 className="h-4 w-4" />
        <span className="sr-only">{i18n.delete}</span>
      </Button>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              {i18n.deleteCorporationDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{i18n.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{i18n.continue}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
