
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Wrench, CheckCircle } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { ServiceForm } from './service-form';
import { returnGaugeFromServiceAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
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

interface ManageServiceButtonProps {
    gauge: Gauge;
    onActionSuccess?: () => void;
}

export function ManageServiceButton({ gauge, onActionSuccess }: ManageServiceButtonProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isReturnDialogOpen, setIsReturnDialogOpen] = useState(false);
  const { i18n } = useI18n();
  const { toast } = useToast();

  const handleReturnFromService = async () => {
    const result = await returnGaugeFromServiceAction(gauge.id);
    if(result.success) {
      toast({
        title: 'Gauge Returned',
        description: `${gauge.name} has been returned from service and is now active.`,
      });
      onActionSuccess?.();
    } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: result.message,
        });
    }
    setIsReturnDialogOpen(false);
  }

  const isOutOfService = gauge.status === 'In Service';

  return (
    <>
      <Button
        variant="outline"
        onClick={() => isOutOfService ? setIsReturnDialogOpen(true) : setIsFormOpen(true)}
      >
        {isOutOfService ? <CheckCircle className="mr-2 h-4 w-4 text-green-500" /> : <Wrench className="mr-2 h-4 w-4" />}
        {isOutOfService ? 'Return from Service' : 'Send for Service'}
      </Button>

      <ServiceForm
        gauge={gauge}
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSuccess={onActionSuccess}
      />
      
      <AlertDialog open={isReturnDialogOpen} onOpenChange={setIsReturnDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Return Gauge From Service?</AlertDialogTitle>
            <AlertDialogDescription>
              Marking this gauge as returned will make it active in the inventory again. Its next calibration date will be recalculated based on the new calibration record you will add.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReturnFromService}>
              Confirm Return
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
