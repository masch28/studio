'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { PersonForm } from './person-form';

export function AddPersonButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        Add Person
      </Button>
      <PersonForm open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
