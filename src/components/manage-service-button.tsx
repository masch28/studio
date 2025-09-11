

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
  const { i18n } = useI18n();
  const { toast } = useToast();

  const handleReturnFromService = async () => {
    const result = await returnGaugeFromServiceAction(gauge.id);
    if(result.success) {
      toast({
        title: 'Gauge Returned',
        description: `${gauge.name} has been returned from service and is now active.`,
      });
      // This is the key change: onActionSuccess will now handle the next step.
      onActionSuccess?.(); 
      setIsReturnDialogOpen(false); // Close this dialog
      setIsQueryCalibrationOpen(true); // Open the next one
    } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: result.message,
        });
        setIsReturnDialogOpen(false);
    }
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
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReturnFromService}>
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
            <AlertDialogCancel>No, Later</AlertDialogCancel>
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
