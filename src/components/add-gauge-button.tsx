
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';

export function AddGaugeButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleSuccess = () => {
    triggerRefresh();
    setIsDialogOpen(false);
  }

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        {i18n.addGauge}
      </Button>
      <GaugeForm 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        onSuccess={handleSuccess} 
      />
    </>
  );
}
