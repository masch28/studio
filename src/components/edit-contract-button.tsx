

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { ContractForm } from './contract-form';
import type { ServiceContract } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

interface EditContractButtonProps {
    contract: ServiceContract;
    onContractUpdate?: () => void;
    isIcon?: boolean;
}

export function EditContractButton({ contract, onContractUpdate, isIcon = false }: EditContractButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onContractUpdate?.();
    setIsDialogOpen(false);
  }
  
  const button = (
       <Button 
        variant={isIcon ? "ghost" : "outline"}
        size={isIcon ? "icon" : "default"}
        className={cn(isIcon && "h-8 w-8 text-muted-foreground hover:text-foreground hover:scale-110 transition-all")}
        onClick={() => setIsDialogOpen(true)}>
        <Pencil className={isIcon ? "h-3.5 w-3.5" : "mr-2 h-4 w-4"} />
        {isIcon ? <span className="sr-only">Edit Contract</span> : i18n.edit}
      </Button>
  );

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent><p>{i18n.edit}</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <ContractForm contract={contract} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
