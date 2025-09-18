

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { GaugeForm } from './gauge-form';
import type { Gauge } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

interface EditGaugeButtonProps {
    gauge: Gauge;
    onGaugeUpdate?: () => void;
    isIcon?: boolean;
}

export function EditGaugeButton({ gauge, onGaugeUpdate, isIcon = false }: EditGaugeButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();
  
  const buttonContent = isIcon ? (
    <>
      <Pencil className="h-3.5 w-3.5" />
      <span className="sr-only">{i18n.editGauge}</span>
    </>
    ) : (
    <>
      <Pencil className="mr-2 h-4 w-4" />
      {i18n.editGauge}
    </>
  );

  const button = (
       <Button 
        variant={isIcon ? "ghost" : "outline"}
        size={isIcon ? "icon" : "default"}
        className={cn(isIcon ? "h-8 w-8 text-muted-foreground hover:text-foreground hover:scale-110 transition-all" : "")}
        onClick={() => setIsDialogOpen(true)}
      >
        {buttonContent}
      </Button>
  )

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent><p>{i18n.edit}</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <GaugeForm gauge={gauge} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={onGaugeUpdate} />
    </>
  );
}
