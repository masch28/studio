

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
import { deletePersonAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

export function DeletePersonButton({ personId, redirectOnDelete = false, onActionSuccess }: { personId: string, redirectOnDelete?: boolean, onActionSuccess?: () => void }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();
  
  const button = (
       <Button 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8 text-destructive/70 hover:bg-destructive/10 hover:text-destructive hover:scale-110 transition-all" 
        onClick={() => setIsDialogOpen(true)}>
        <Trash2 className="h-3.5 w-3.5" />
        <span className="sr-only">{i18n.deletePersonTooltip}</span>
      </Button>
  );

  const handleDelete = async () => {
    setIsSubmitting(true);
    const result = await deletePersonAction(personId);
    if (result.success) {
      toast({
        title: i18n.personDeleted,
        description: i18n.personDeletedMessage,
      });
      onActionSuccess?.();
       if (redirectOnDelete) {
        router.push('/dashboard/people');
      }
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.deletePersonError,
      });
    }
    setIsSubmitting(false);
    setIsDialogOpen(false);
  };

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent><p>{i18n.delete}</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
            <AlertDialogDescription>
              {i18n.deletePersonDescription}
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
