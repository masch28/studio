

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
import { deleteCalibrationRecordAction } from '@/lib/actions';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';
import { DropdownMenuItem } from './ui/dropdown-menu';

interface DeleteCalibrationRecordButtonProps {
    gaugeId: string;
    recordId: string;
    onRecordDelete?: () => void;
    asMenuItem?: boolean;
}

export function DeleteCalibrationRecordButton({ gaugeId, recordId, onRecordDelete, asMenuItem = false }: DeleteCalibrationRecordButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { i18n } = useI18n();
  
  const handleDelete = async () => {
    setIsSubmitting(true);
    const result = await deleteCalibrationRecordAction(gaugeId, recordId);
    if (result.success) {
      toast({
        title: 'Record Deleted',
        description: 'The calibration record has been removed.',
      });
      onRecordDelete?.();
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message || 'Failed to delete record.',
      });
    }
    setIsSubmitting(false);
    setIsDialogOpen(false);
  };
  
  if (asMenuItem) {
    return (
        <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                <span>{i18n.delete}</span>
            </DropdownMenuItem>
            <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete this calibration record. This may affect the gauge's calibration status.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90">
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Continue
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
        variant="ghost" 
        size="icon" 
        className="h-8 w-8 text-destructive/70 hover:bg-destructive/10 hover:text-destructive" 
        onClick={() => setIsDialogOpen(true)}
        >
        <Trash2 className="h-4 w-4" />
        <span className="sr-only">Delete Record</span>
      </Button>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this calibration record. This may affect the gauge's calibration status.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
