'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import type { Gauge } from '@/lib/types';

export function EditGaugeButton({ gauge }: { gauge: Gauge }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        Edit
      </Button>
      <GaugeForm gauge={gauge} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
