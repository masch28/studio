

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import { useI18n } from '@/hooks/use-i18n';

export function AddGaugeButton({ onGaugeAdd }: { onGaugeAdd: () => void }) {
  const { i18n } = useI18n();

  return (
      <Button onClick={onGaugeAdd}>
        <PlusCircle />
        {i18n.addGauge}
      </Button>
  );
}
