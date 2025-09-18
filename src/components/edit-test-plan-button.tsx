

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { TestPlanForm } from './test-plan-form';
import type { TestPlan } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';
import { DropdownMenuItem } from './ui/dropdown-menu';

interface EditTestPlanButtonProps {
    testPlan: TestPlan;
    onTestPlanUpdate?: () => void;
    asMenuItem?: boolean;
}

export function EditTestPlanButton({ testPlan, onTestPlanUpdate, asMenuItem = false }: EditTestPlanButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { i18n } = useI18n();

  const handleSuccess = () => {
    onTestPlanUpdate?.();
    setIsDialogOpen(false);
  }

  if (asMenuItem) {
    return (
        <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setIsDialogOpen(true); }}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>{i18n.edit}</span>
            </DropdownMenuItem>
            <TestPlanForm testPlan={testPlan} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
        </>
    );
  }


  return (
    <>
      <Button 
        variant="outline"
        onClick={() => setIsDialogOpen(true)}>
        <Pencil className="mr-2 h-4 w-4" />
        'Prüfplan bearbeiten'
      </Button>
      <TestPlanForm testPlan={testPlan} open={isDialogOpen} onOpenChange={setIsDialogOpen} onSuccess={handleSuccess} />
    </>
  );
}
