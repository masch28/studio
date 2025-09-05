
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SlidersHorizontal } from 'lucide-react';
import { AssignGaugesForm } from './assign-gauges-form';
import type { Corporation, Gauge } from '@/lib/types';

export function AssignGaugesButton({ corporation, allGauges }: { corporation: Corporation, allGauges: Gauge[] }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="icon" onClick={() => setIsDialogOpen(true)}>
        <SlidersHorizontal className="h-4 w-4" />
         <span className="sr-only">Assign Gauges</span>
      </Button>
      <AssignGaugesForm 
        corporation={corporation}
        allGauges={allGauges}
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
    />
    </>
  );
}
