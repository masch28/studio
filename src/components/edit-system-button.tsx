
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { SystemForm } from './system-form';
import type { PlantSystem } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { DropdownMenuItem } from './ui/dropdown-menu';

interface EditSystemButtonProps {
  system: PlantSystem;
  onSystemUpdate?: () => void;
  asMenuItem?: boolean;
}

export function EditSystemButton({ system, onSystemUpdate, asMenuItem = false }: EditSystemButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onSystemUpdate?.();
    setIsDialogOpen(false);
  };
  
  if (asMenuItem) {
      return (
        <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>{i18n.edit}</span>
            </DropdownMenuItem>
            <SystemForm system={system} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
        </>
      )
  }

  return (
    <>
      <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        {i18n.edit}
      </Button>
      <SystemForm system={system} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
