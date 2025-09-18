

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
import { DropdownMenuItem } from './ui/dropdown-menu';

export function DeleteServiceProviderButton({ serviceProviderId, redirectOnDelete = false, asMenuItem = false }: { serviceProviderId: string, redirectOnDelete?: boolean, asMenuItem?: boolean }) {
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
                    <AlertDialogCancel>{i18n.cancel}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>{i18n.continue}</AlertDialogAction>
                </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
  }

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
