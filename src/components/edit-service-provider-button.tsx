
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { ServiceProviderForm } from './service-provider-form';
import type { Corporation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

export function EditServiceProviderButton({ serviceProvider }: { serviceProvider: Corporation }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  return (
    <>
      <Button variant="outline" size="icon" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="h-4 w-4" />
        <span className="sr-only">{i18n.edit}</span>
      </Button>
      <ServiceProviderForm serviceProvider={serviceProvider} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
