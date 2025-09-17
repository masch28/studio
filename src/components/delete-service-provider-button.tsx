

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
import { useRefresh } from '@/hooks/use-refresh';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

export function DeleteServiceProviderButton({ serviceProviderId, redirectOnDelete = false }: { serviceProviderId: string, redirectOnDelete?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleDelete = async () => {
    const result = await deleteCorporationAction(serviceProviderId);
    if (result.success) {
      toast({
        title: i18n.serviceProviderDeleted,
        description: i18n.serviceProviderDeletedMessage,
      });
      triggerRefresh();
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
    setIsDialogOpen(false);
  };
  
  const button = (
      <Button 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8 text-destructive/70 hover:bg-destructive/10 hover:text-destructive hover:scale-110 transition-all" 
        onClick={() => setIsDialogOpen(true)}>
        <Trash2 className="h-3.5 w-3.5" />
        <span className="sr-only">{i18n.delete}</span>
      </Button>
  )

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
            <AlertDialogCancel>{i18n.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{i18n.continue}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
