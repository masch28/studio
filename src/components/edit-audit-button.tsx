
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { AuditForm } from './audit-form';
import type { Audit } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { DropdownMenuItem } from './ui/dropdown-menu';

interface EditAuditButtonProps {
  audit: Audit;
  onAuditUpdate?: () => void;
  asMenuItem?: boolean;
}

export function EditAuditButton({ audit, onAuditUpdate, asMenuItem = false }: EditAuditButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onAuditUpdate?.();
    setIsDialogOpen(false);
  };
  
  if (asMenuItem) {
      return (
        <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>{i18n.edit}</span>
            </DropdownMenuItem>
            <AuditForm audit={audit} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
        </>
      )
  }

  return (
    <>
      <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        {i18n.edit}
      </Button>
      <AuditForm audit={audit} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
