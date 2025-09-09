

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { ContractForm } from './contract-form';
import type { ServiceContract } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';

interface EditContractButtonProps {
    contract: ServiceContract;
    onContractUpdate?: () => void;
}

export function EditContractButton({ contract, onContractUpdate }: EditContractButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onContractUpdate?.();
    setIsDialogOpen(false);
  }

  return (
    <>
      <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        {i18n.edit}
      </Button>
      <ContractForm contract={contract} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
