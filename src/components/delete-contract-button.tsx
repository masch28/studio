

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
import { deleteServiceContractAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { DropdownMenuItem } from './ui/dropdown-menu';

export function DeleteContractButton({ contractId, onActionSuccess, isIcon = false, asMenuItem = false, redirectOnDelete = false }: { contractId: string, onActionSuccess?: () => void, isIcon?: boolean, asMenuItem?: boolean, redirectOnDelete?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();

  const handleDelete = async () => {
    setIsSubmitting(true);
    const result = await deleteServiceContractAction(contractId);
    if (result.success) {
      toast({
        title: 'Contract Deleted',
        description: 'The service contract was successfully deleted.',
      });
      if (onActionSuccess) {
        onActionSuccess();
      }
      if (redirectOnDelete) {
        router.push('/dashboard/contracts');
      }
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || 'Failed to delete service contract.',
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
            <DropdownMenuItem onSelect={(e) => {e.preventDefault(); setIsDialogOpen(true)}} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                {triggerContent}
            </DropdownMenuItem>
            <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{i18n.areYouSure}</AlertDialogTitle>
                        <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete this service contract and unlink it from all associated gauges.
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
  
  const buttonContent = isIcon ? (
    <>
      <Trash2 className="h-3.5 w-3.5" />
      <span className="sr-only">Delete Contract</span>
    </>
  ) : (
    <>
      <Trash2 className="mr-2 h-4 w-4" />
      {i18n.delete}
    </>
  );
  
  const button = (
       <Button 
        variant={isIcon ? "ghost" : "destructive"}
        size={isIcon ? "icon" : "default"}
        className={cn(
            isIcon && "h-8 w-8 text-destructive/70 hover:bg-destructive/10 hover:text-destructive hover:scale-110 transition-all"
        )}
        onClick={(e) => {
            e.stopPropagation();
            setIsDialogOpen(true);
        }}
      >
        {buttonContent}
      </Button>
  );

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
              This action cannot be undone. This will permanently delete this service contract and unlink it from all associated gauges.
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
