'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { deleteGaugeAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';

export function DeleteGaugeButton({ gaugeId }: { gaugeId: string }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();

  const handleDelete = async () => {
    const result = await deleteGaugeAction(gaugeId);
    if (result.success) {
      toast({
        title: i18n.gaugeDeleted,
        description: i18n.gaugeDeletedMessage,
      });
      router.push('/dashboard');
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.deleteGaugeError,
      });
    }
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setIsDialogOpen(true)}>
        <Trash2 className="mr-2 h-4 w-4" />
        {i18n.delete}
      </Button>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              {i18n.deleteGaugeDescription}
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
