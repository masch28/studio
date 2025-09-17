
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { PersonForm } from './person-form';
import type { Person } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

export function EditPersonButton({ person, isIcon = false }: { person: Person, isIcon?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleSuccess = () => {
    triggerRefresh();
    setIsDialogOpen(false);
  };
  
  const buttonContent = isIcon ? (
      <>
        <Pencil className="h-3.5 w-3.5" />
        <span className="sr-only">{i18n.editPersonTooltip}</span>
      </>
  ) : (
      <>{i18n.editPersonTooltip}</>
  )
  
  const button = (
    <Button 
        variant="ghost" 
        size={isIcon ? "icon" : "default"} 
        className={cn(isIcon ? "h-8 w-8" : "", "text-muted-foreground hover:text-foreground hover:scale-110 transition-all")}
        onClick={() => setIsDialogOpen(true)}>
        {buttonContent}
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

      <PersonForm person={person} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
