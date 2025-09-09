
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { ServiceProviderForm } from './service-provider-form';
import { useI18n } from '@/hooks/use-i18n';

export function AddServiceProviderButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        {i18n.addServiceProvider}
      </Button>
      <ServiceProviderForm open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
