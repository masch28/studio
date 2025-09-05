
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { CorporationForm } from './corporation-form';

export function AddCorporationButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        Add Corporation
      </Button>
      <CorporationForm open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
