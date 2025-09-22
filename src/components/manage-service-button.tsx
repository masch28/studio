

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Wrench, CheckCircle } from 'lucide-react';
import type { Gauge, Corporation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { ServiceForm } from './service-form';
import { ReturnFromServiceDialog } from './return-from-service-dialog';

interface ManageServiceButtonProps {
    gauge: Gauge;
    corporations: Corporation[];
    availableGauges: Gauge[];
    onActionSuccess?: () => void;
}

export function ManageServiceButton({ gauge, corporations, availableGauges, onActionSuccess }: ManageServiceButtonProps) {
  const [isServiceFormOpen, setIsServiceFormOpen] = useState(false);
  const [isReturnDialogOpen, setIsReturnDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const isOutOfService = gauge.status === 'In Service';
  
  return (
    <>
      <Button
        variant="outline"
        onClick={() => isOutOfService ? setIsReturnDialogOpen(true) : setIsServiceFormOpen(true)}
      >
        {isOutOfService ? <CheckCircle className="mr-2 h-4 w-4 text-green-500" /> : <Wrench className="mr-2 h-4 w-4" />}
        {isOutOfService ? i18n.returnFromService : i18n.sendForService}
      </Button>

      <ServiceForm
        gauge={gauge}
        corporations={corporations}
        availableGauges={availableGauges}
        open={isServiceFormOpen}
        onOpenChange={setIsServiceFormOpen}
        onSuccess={onActionSuccess}
      />
      
       <ReturnFromServiceDialog
        gauge={gauge}
        open={isReturnDialogOpen}
        onOpenChange={setIsReturnDialogOpen}
        onSuccess={onActionSuccess}
      />
    </>
  );
}
