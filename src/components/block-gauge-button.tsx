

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
import { useI18n } from '@/hooks/use-i18n';

interface BlockGaugeButtonProps {
    gauge: Gauge;
    onActionSuccess?: () => void;
}

export function BlockGaugeButton({ gauge, onActionSuccess }: BlockGaugeButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const { toast } = useToast();
  const { i18n } = useI18n();
  const { isBlocked } = gauge;

  const handleAction = async () => {
    setIsSubmitting(true);
    const result = await setGaugeBlockedAction(gauge.id, !isBlocked, blockReason);
    if (result.success) {
      toast({
        title: isBlocked ? i18n.gaugeUnblocked : i18n.gaugeBlocked,
        description: isBlocked 
            ? i18n.gaugeHasBeenUnblocked.replace('{gaugeName}', gauge.name) 
            : i18n.gaugeHasBeenBlocked.replace('{gaugeName}', gauge.name),
      });
      onActionSuccess?.();
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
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
              {isBlocked ? i18n.unblock : i18n.block}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isBlocked ? i18n.returnGaugeToService : i18n.takeGaugeOutOfService}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isBlocked ? i18n.areYouSureUnblock : i18n.areYouSureBlock}</AlertDialogTitle>
            <AlertDialogDescription>
                {isBlocked 
                ? i18n.unblockGaugeDialogDescription
                : i18n.blockGaugeDialogDescription
                }
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!isBlocked && (
            <div className="grid gap-2">
                <Label htmlFor="block-reason">{i18n.reasonForBlocking}</Label>
                <Textarea
                    id="block-reason"
                    placeholder={i18n.reasonForBlockingPlaceholder}
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>{i18n.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleAction} disabled={isSubmitting} className={isBlocked ? '' : 'bg-destructive hover:bg-destructive/90'}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {i18n.continue}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
