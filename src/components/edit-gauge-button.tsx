

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

interface EditGaugeButtonProps {
    gauge: Gauge;
    onGaugeUpdate?: () => void;
}

export function EditGaugeButton({ gauge, onGaugeUpdate }: EditGaugeButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  return (
    <>
      <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        {i18n.editGauge}
      </Button>
      <GaugeForm gauge={gauge} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={onGaugeUpdate} />
    </>
  );
}
