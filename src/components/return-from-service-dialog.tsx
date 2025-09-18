

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { FilePlus2, XCircle } from 'lucide-react';
import { AddCalibrationRecordForm } from './add-calibration-record-form';
import { CancelServiceDialog } from './cancel-service-dialog';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

interface ReturnFromServiceDialogProps {
  gauge: Gauge;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ReturnFromServiceDialog({ gauge, open, onOpenChange, onSuccess }: ReturnFromServiceDialogProps) {
  const [isCalibrationFormOpen, setIsCalibrationFormOpen] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const { i18n } = useI18n();
  
  const handleSuccess = () => {
    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{i18n.returnFromServiceTitle.replace('{gaugeName}', gauge.name)}</DialogTitle>
            <DialogDescription>
              {i18n.returnFromServiceDescription}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
            <button
              onClick={() => setIsCalibrationFormOpen(true)}
              className="flex flex-col items-center justify-center p-6 border rounded-lg text-center hover:bg-accent hover:border-primary transition-all"
            >
              <FilePlus2 className="h-10 w-10 mb-2 text-primary" />
              <h3 className="font-semibold">{i18n.returnWithNewCalibration}</h3>
              <p className="text-sm text-muted-foreground">{i18n.returnWithNewCalibrationDescription}</p>
            </button>
            <button
              onClick={() => setIsCancelDialogOpen(true)}
              className="flex flex-col items-center justify-center p-6 border rounded-lg text-center hover:bg-accent hover:border-destructive transition-all"
            >
              <XCircle className="h-10 w-10 mb-2 text-destructive" />
              <h3 className="font-semibold">{i18n.cancelServiceStatus}</h3>
              <p className="text-sm text-muted-foreground">{i18n.cancelServiceStatusDescription}</p>
            </button>
          </div>
           <DialogFooter>
                <DialogClose asChild>
                    <Button variant="outline">{i18n.cancel}</Button>
                </DialogClose>
            </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Nested Dialogs */}
      <AddCalibrationRecordForm
        gauge={{...gauge, calibrationType: 'External'}}
        open={isCalibrationFormOpen}
        onOpenChange={setIsCalibrationFormOpen}
        onSuccess={handleSuccess}
        isReturnFromServiceFlow={true}
      />
      <CancelServiceDialog
        gauge={gauge}
        open={isCancelDialogOpen}
        onOpenChange={setIsCancelDialogOpen}
        onSuccess={handleSuccess}
      />
    </>
  );
}

