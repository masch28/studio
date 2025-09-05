
'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import type { Corporation, Gauge } from '@/lib/types';
import { assignGaugesToCorporationAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from './ui/scroll-area';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';

interface AssignGaugesFormProps {
  corporation: Corporation;
  allGauges: Gauge[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AssignGaugesForm({ corporation, allGauges, open, onOpenChange }: AssignGaugesFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const currentlyAssignedGaugeIds = allGauges
    .filter(g => g.calibratingCorporation === corporation.name)
    .map(g => g.id);
    
  const [selectedGaugeIds, setSelectedGaugeIds] = useState<string[]>(currentlyAssignedGaugeIds);

  const handleCheckboxChange = (gaugeId: string, checked: boolean) => {
    setSelectedGaugeIds(prev => 
      checked ? [...prev, gaugeId] : prev.filter(id => id !== gaugeId)
    );
  };

  const onSubmit = async () => {
    setIsSubmitting(true);
    const result = await assignGaugesToCorporationAction(corporation.id, selectedGaugeIds);

    if (result.success) {
      toast({
        title: 'Assignments Updated',
        description: `Gauges have been assigned to ${corporation.name}.`,
      });
      onOpenChange(false);
    } else {
       toast({
        variant: 'destructive',
        title: 'Something went wrong',
        description: result.message || 'There was a problem with your request.',
      });
    }
    setIsSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Gauges to {corporation.name}</DialogTitle>
          <DialogDescription>
            Select which gauges are calibrated externally by this corporation.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-72 w-full rounded-md border p-4">
            <div className="space-y-4">
                {allGauges.map(gauge => (
                    <div key={gauge.id} className="flex items-center space-x-2">
                        <Checkbox
                            id={`gauge-${gauge.id}`}
                            checked={selectedGaugeIds.includes(gauge.id)}
                            onCheckedChange={(checked) => handleCheckboxChange(gauge.id, !!checked)}
                        />
                        <Label htmlFor={`gauge-${gauge.id}`} className='w-full cursor-pointer'>
                            <div className='flex justify-between'>
                                <span>{gauge.name}</span>
                                <span className='text-xs text-muted-foreground'>{gauge.serialNumber}</span>
                            </div>
                        </Label>
                    </div>
                ))}
            </div>
        </ScrollArea>

        <DialogFooter>
            <DialogClose asChild>
            <Button type="button" variant="outline">
                Cancel
            </Button>
            </DialogClose>
            <Button type="button" onClick={onSubmit} disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Assignments
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
