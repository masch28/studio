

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
import { deleteTestPlanAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { DropdownMenuItem } from './ui/dropdown-menu';

export function DeleteTestPlanButton({ testPlanId, onActionSuccess, asMenuItem = false, redirectOnDelete = false }: { testPlanId: string, onActionSuccess?: () => void, asMenuItem?: boolean, redirectOnDelete?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();

  const handleDelete = async () => {
    setIsSubmitting(true);
    const result = await deleteTestPlanAction(testPlanId);
    if (result.success) {
      toast({
        title: 'Test Plan Deleted',
        description: 'The test plan was successfully deleted.',
      });
      if (onActionSuccess) {
        onActionSuccess();
      }
      if (redirectOnDelete) {
        router.push('/dashboard/test-plans');
      }
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || 'Failed to delete test plan.',
      });
    }
    setIsSubmitting(false);
    setIsDialogOpen(false);
  };
  
   if (asMenuItem) {
    return (
        <>
            <DropdownMenuItem onSelect={(e) => {e.preventDefault(); setIsDialogOpen(true)}} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                <span>{i18n.delete}</span>
            </DropdownMenuItem>
             <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
                    <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete this test plan.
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
      <Button 
        variant="destructive"
        onClick={() => setIsDialogOpen(true)}
      >
        <Trash2 className="mr-2 h-4 w-4" />
        {i18n.delete}
      </Button>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this test plan.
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
