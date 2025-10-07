
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { SystemForm } from './system-form';
import { useI18n } from '@/hooks/use-i18n';

export function AddSystemButton({ onSystemAdd }: { onSystemAdd?: () => void }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onSystemAdd?.();
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        Neue Anlage anlegen
      </Button>
      <SystemForm open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
