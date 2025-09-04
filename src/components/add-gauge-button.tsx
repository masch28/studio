'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { GaugeForm } from './gauge-form';

export function AddGaugeButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        Add Gauge
      </Button>
      <GaugeForm open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
