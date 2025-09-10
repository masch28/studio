
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { CorporationForm } from './corporation-form';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';

export function AddServiceProviderButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleSuccess = () => {
    triggerRefresh();
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        {i18n.addServiceProvider}
      </Button>
      <CorporationForm open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess}/>
    </>
  );
}
