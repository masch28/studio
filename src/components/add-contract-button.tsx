

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { ContractForm } from './contract-form';
import { useI18n } from '@/hooks/use-i18n';

export function AddContractButton({ onContractAdd }: { onContractAdd?: () => void }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onContractAdd?.();
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button onClick={() => setIsDialogOpen(true)}>
        <PlusCircle />
        {i18n.addNewContract}
      </Button>
      <ContractForm
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={handleSuccess}
      />
    </>
  );
}
