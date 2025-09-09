

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { AddCalibrationRecordForm } from './add-calibration-record-form';
import type { Gauge, CalibrationRecord } from '@/lib/types';

interface EditCalibrationRecordButtonProps {
  gauge: Gauge;
  record: CalibrationRecord;
  onRecordUpdate?: () => void;
}

export function EditCalibrationRecordButton({ gauge, record, onRecordUpdate }: EditCalibrationRecordButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="h-4 w-4" />
        <span className="sr-only">Edit Record</span>
      </Button>
      <AddCalibrationRecordForm
        gauge={gauge}
        record={record}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={onRecordUpdate}
      />
    </>
  );
}
