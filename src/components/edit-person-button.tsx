'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { PersonForm } from './person-form';
import type { Person } from '@/lib/types';

export function EditPersonButton({ person }: { person: Person }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="h-4 w-4" />
        <span className="sr-only">Edit Person</span>
      </Button>
      <PersonForm person={person} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
