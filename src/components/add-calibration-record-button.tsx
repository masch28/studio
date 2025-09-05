'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { AddCalibrationRecordForm } from './add-calibration-record-form';
import type { Gauge } from '@/lib/types';

export function AddCalibrationRecordButton({ gauge }: { gauge: Gauge }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)} disabled={gauge.isBlocked}>
        <PlusCircle />
        Add Record
      </Button>
      <AddCalibrationRecordForm
        gauge={gauge}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
  );
}
