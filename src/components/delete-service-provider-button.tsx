

'use client';

import { useState } from 'react';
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
import { deleteCorporationAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { DropdownMenuItem } from './ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { cn } from '@/lib/utils';

export function DeleteServiceProviderButton({ serviceProviderId, onActionSuccess, redirectOnDelete = false, asMenuItem = false }: { serviceProviderId: string, onActionSuccess?: () => void, redirectOnDelete?: boolean, asMenuItem?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleDelete = async () => {
    setIsSubmitting(true);
    const result = await deleteCorporationAction(serviceProviderId);
    if (result.success) {
      toast({
        title: i18n.serviceProviderDeleted,
        description: i18n.serviceProviderDeletedMessage,
      });
      onActionSuccess?.();
       if (redirectOnDelete) {
        router.push('/dashboard/service-providers');
      }
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.deleteServiceProviderError,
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
                    {i18n.deleteServiceProviderDescription}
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
  
  const button = (
       <Button 
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-destructive/70 hover:bg-destructive/10 hover:text-destructive"
        onClick={(e) => {
            e.stopPropagation();
            setIsDialogOpen(true);
        }}
      >
        <Trash2 className="h-4 w-4" />
        <span className="sr-only">Dienstleister löschen</span>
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
              {i18n.deleteServiceProviderDescription}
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
