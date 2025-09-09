'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { AddCalibrationRecordForm } from './add-calibration-record-form';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

export function AddCalibrationRecordButton({ gauge, onRecordAdd }: { gauge: Gauge, onRecordAdd?: () => void }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)} disabled={gauge.isBlocked}>
        <PlusCircle />
        {i18n.addRecord}
      </Button>
      <AddCalibrationRecordForm
        gauge={gauge}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={onRecordAdd}
      />
    </>
  );
}
