'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { PersonForm } from './person-form';
import type { Person } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';

export function EditPersonButton({ person }: { person: Person }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleSuccess = () => {
    triggerRefresh();
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button variant="outline" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="h-4 w-4" />
        <span className="sr-only">{i18n.editPersonTooltip}</span>
      </Button>
      <PersonForm person={person} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
