
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import { de } from '@/lib/i18n';

export function AddGaugeButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        {de.addGauge}
      </Button>
      <GaugeForm open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
