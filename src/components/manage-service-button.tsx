
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Wrench, CheckCircle } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { ServiceForm } from './service-form';
import { AddCalibrationRecordForm } from './add-calibration-record-form';

interface ManageServiceButtonProps {
    gauge: Gauge;
    onActionSuccess?: () => void;
}

export function ManageServiceButton({ gauge, onActionSuccess }: ManageServiceButtonProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isCalibrationFormOpen, setIsCalibrationFormOpen] = useState(false);
  const { i18n } = useI18n();

  const isOutOfService = gauge.status === 'In Service';
  
  const handleSuccess = () => {
    onActionSuccess?.();
    setIsCalibrationFormOpen(false);
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => isOutOfService ? setIsCalibrationFormOpen(true) : setIsFormOpen(true)}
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
      
      <AddCalibrationRecordForm
        gauge={{...gauge, calibrationType: 'External'}} // Force external type for this flow
        open={isCalibrationFormOpen}
        onOpenChange={setIsCalibrationFormOpen}
        onSuccess={handleSuccess}
        isReturnFromServiceFlow={true}
      />
    </>
  );
}
