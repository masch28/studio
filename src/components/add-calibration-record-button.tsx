'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { AddCalibrationRecordForm } from './add-calibration-record-form';

export function AddCalibrationRecordButton({ gaugeId }: { gaugeId: string }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        Add Record
      </Button>
      <AddCalibrationRecordForm
        gaugeId={gaugeId}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
  );
}
