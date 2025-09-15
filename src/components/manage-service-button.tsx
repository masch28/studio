

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Wrench, CheckCircle, Loader2 } from 'lucide-react';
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
import { AddCalibrationRecordForm } from './add-calibration-record-form';

interface ManageServiceButtonProps {
    gauge: Gauge;
    onActionSuccess?: () => void;
}

export function ManageServiceButton({ gauge, onActionSuccess }: ManageServiceButtonProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isReturnDialogOpen, setIsReturnDialogOpen] = useState(false);
  const [isQueryCalibrationOpen, setIsQueryCalibrationOpen] = useState(false);
  const [isCalibrationFormOpen, setIsCalibrationFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { i18n } = useI18n();
  const { toast } = useToast();

  const handleReturnFromService = async () => {
    setIsSubmitting(true);
    const result = await returnGaugeFromServiceAction(gauge.id);
    if(result.success) {
      toast({
        title: 'Gauge Returned',
        description: `${gauge.name} has been returned from service and is now active.`,
      });
      setIsReturnDialogOpen(false); 
      // We must wait for the state to update and dialog to close before opening the next one.
      setTimeout(() => setIsQueryCalibrationOpen(true), 100);
      onActionSuccess?.(); 
    } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: result.message,
        });
        setIsReturnDialogOpen(false);
    }
    setIsSubmitting(false);
  }

  const handleQueryConfirm = () => {
    setIsQueryCalibrationOpen(false);
    setIsCalibrationFormOpen(true);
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
              Confirming will mark the gauge as active and available for use.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReturnFromService} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Return
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isQueryCalibrationOpen} onOpenChange={setIsQueryCalibrationOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add Calibration Record?</AlertDialogTitle>
            <AlertDialogDescription>
              The gauge has been returned. Would you like to add the calibration record from the service provider now?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsQueryCalibrationOpen(false)}>No, Later</AlertDialogCancel>
            <AlertDialogAction onClick={handleQueryConfirm}>
              Yes, Add Record
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

       <AddCalibrationRecordForm
        gauge={{...gauge, calibrationType: 'External'}} // Force external type for this flow
        open={isCalibrationFormOpen}
        onOpenChange={setIsCalibrationFormOpen}
        onSuccess={onActionSuccess}
      />
    </>
  );
}
