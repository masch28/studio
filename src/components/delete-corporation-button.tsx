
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

export function DeleteCorporationButton({ corporationId, redirectOnDelete = false }: { corporationId: string, redirectOnDelete?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleDelete = async () => {
    const result = await deleteCorporationAction(corporationId);
    if (result.success) {
      toast({
        title: 'Corporation Deleted',
        description: 'The corporation has been successfully removed.',
      });
       if (redirectOnDelete) {
        router.push('/dashboard/corporations');
      }
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message || 'Failed to delete corporation.',
      });
    }
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button variant="destructive" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Trash2 className="h-4 w-4" />
      </Button>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the corporation. Any gauges assigned to this corporation for external calibration will be reset to 'Internal'.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
