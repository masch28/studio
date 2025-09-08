
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Ban, Unlock, Loader2 } from 'lucide-react';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { setGaugeBlockedAction } from '@/lib/actions';
import type { Gauge } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';

export function BlockGaugeButton({ gauge }: { gauge: Gauge }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const { toast } = useToast();
  const { isBlocked } = gauge;

  const handleAction = async () => {
    setIsSubmitting(true);
    const result = await setGaugeBlockedAction(gauge.id, !isBlocked, blockReason);
    if (result.success) {
      toast({
        title: `Gauge ${isBlocked ? 'Unblocked' : 'Blocked'}`,
        description: `The gauge "${gauge.name}" has been successfully ${isBlocked ? 'unblocked' : 'blocked'}.`,
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message || `Failed to ${isBlocked ? 'unblock' : 'block'} gauge.`,
      });
    }
    setIsSubmitting(false);
    setIsDialogOpen(false);
    setBlockReason('');
  };

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                !isBlocked &&
                  'border-destructive bg-destructive/10 text-destructive hover:bg-destructive/20'
              )}
              onClick={() => setIsDialogOpen(true)}
            >
              {isBlocked ? <Unlock className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
              {isBlocked ? 'Unblock' : 'Block'}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isBlocked ? 'Return this gauge to service' : 'Take this gauge out of service'}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to {isBlocked ? 'unblock' : 'block'} this gauge?</AlertDialogTitle>
            <AlertDialogDescription>
                {isBlocked 
                ? 'Unblocking this gauge will return it to service. Its calibration status will be recalculated.'
                : 'Blocking this gauge will take it out of service. You will not be able to add calibration records until it is unblocked.'
                }
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!isBlocked && (
            <div className="grid gap-2">
                <Label htmlFor="block-reason">Reason for Blocking (Optional)</Label>
                <Textarea
                    id="block-reason"
                    placeholder="e.g., Sent for maintenance, screen broken..."
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleAction} disabled={isSubmitting} className={isBlocked ? '' : 'bg-destructive hover:bg-destructive/90'}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
