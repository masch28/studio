
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { AddCalibrationRecordForm } from './add-calibration-record-form';
import type { Gauge, CalibrationRecord } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

interface AddCalibrationRecordButtonProps {
    gauge: Gauge;
    record?: CalibrationRecord; // To enable editing
    onRecordAdd?: () => void;
    onRecordUpdate?: () => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
}

export function AddCalibrationRecordButton({
  gauge,
  record,
  onRecordAdd,
  onRecordUpdate,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  disabled = false,
}: AddCalibrationRecordButtonProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const { i18n } = useI18n();

  const isControlled = controlledOpen !== undefined && controlledOnOpenChange !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const onOpenChange = isControlled ? controlledOnOpenChange : setInternalOpen;
  
  const isEditMode = !!record;

  const handleSuccess = () => {
    if (isEditMode) {
      onRecordUpdate?.();
    } else {
      onRecordAdd?.();
    }
    onOpenChange(false);
  };
  
  // If this component is being used in a controlled way (like from the history table),
  // we don't render the trigger button.
  if (isControlled) {
      return (
           <AddCalibrationRecordForm
              gauge={gauge}
              record={record}
              open={open}
              onOpenChange={onOpenChange}
              onSuccess={handleSuccess}
            />
      )
  }

  return (
    <>
      <Button onClick={() => onOpenChange(true)} disabled={disabled || gauge.isBlocked}>
        <PlusCircle />
        {i18n.addRecord}
      </Button>
      <AddCalibrationRecordForm
        gauge={gauge}
        open={open}
        onOpenChange={onOpenChange}
        onSuccess={handleSuccess}
      />
    </>
  );
}
