

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { DropdownMenuItem } from './ui/dropdown-menu';

interface EditGaugeButtonProps {
    gauge: Gauge;
    onGaugeUpdate?: () => void;
    asMenuItem?: boolean;
}

export function EditGaugeButton({ gauge, onGaugeUpdate, asMenuItem = false }: EditGaugeButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onGaugeUpdate?.();
    setIsDialogOpen(false);
  }
  
  if (asMenuItem) {
    return (
        <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>{i18n.edit}</span>
            </DropdownMenuItem>
            <GaugeForm gauge={gauge} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
        </>
    );
  }

  return (
    <>
      <Button 
        variant="outline"
        onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        {i18n.editGauge}
      </Button>
      <GaugeForm gauge={gauge} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
