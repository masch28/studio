
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { CorporationForm } from './corporation-form';
import type { Corporation } from '@/lib/types';

export function EditCorporationButton({ corporation }: { corporation: Corporation }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="h-4 w-4" />
      </Button>
      <CorporationForm corporation={corporation} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
