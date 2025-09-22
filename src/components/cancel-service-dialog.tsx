
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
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
import { cancelServiceAction } from '@/lib/actions';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

interface CancelServiceDialogProps {
  gauge: Gauge;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CancelServiceDialog({ gauge, open, onOpenChange, onSuccess }: CancelServiceDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { i18n } = useI18n();

  const handleCancelService = async () => {
    setIsSubmitting(true);
    const result = await cancelServiceAction(gauge.id);
    if (result.success) {
      toast({
        title: i18n.serviceCanceled,
        description: i18n.gaugeReturnedToActiveStatus.replace('{gaugeName}', gauge.name),
      });
      onSuccess?.();
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.failedToCancelService,
      });
    }
    setIsSubmitting(false);
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{i18n.cancelInServiceStatusTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {i18n.cancelInServiceStatusDescription.replace('{gaugeName}', `"${gauge.name}"`)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>{i18n.back}</AlertDialogCancel>
          <AlertDialogAction onClick={handleCancelService} disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {i18n.yesCancelService}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
