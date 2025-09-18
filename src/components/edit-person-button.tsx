

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { PersonForm } from './person-form';
import type { Person } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { cn } from '@/lib/utils';
import { DropdownMenuItem } from './ui/dropdown-menu';

export function EditPersonButton({ person, asMenuItem = false }: { person: Person, asMenuItem?: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();
  const { triggerRefresh } = useRefresh();

  const handleSuccess = () => {
    triggerRefresh();
    setIsDialogOpen(false);
  };
  
  if (asMenuItem) {
    return (
        <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>{i18n.edit}</span>
            </DropdownMenuItem>
            <PersonForm person={person} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
        </>
    );
  }

  return (
    <>
      <Button 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8 text-muted-foreground hover:text-foreground"
        onClick={() => setIsDialogOpen(true)}>
        <Pencil className="h-4 w-4" />
        <span className="sr-only">{i18n.editPerson}</span>
      </Button>
      <PersonForm person={person} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
