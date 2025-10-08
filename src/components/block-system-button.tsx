
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Ban, Unlock, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { setSystemBlockedAction } from '@/lib/actions';
import type { PlantSystem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { useI18n } from '@/hooks/use-i18n';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format, parse } from 'date-fns';
import { Input } from './ui/input';

interface BlockSystemButtonProps {
    system: PlantSystem;
    onActionSuccess?: () => void;
}

export function BlockSystemButton({ system, onActionSuccess }: BlockSystemButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [blockedDate, setBlockedDate] = useState<Date | undefined>(new Date());
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const { isBlocked } = system;
  
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [dateInputValue, setDateInputValue] = useState('');
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  useEffect(() => {
    if (isDialogOpen && !isBlocked) {
        const initialDate = new Date();
        setBlockedDate(initialDate);
        setSelectedDate(initialDate);
        setDateInputValue(format(initialDate, dateFormat));
    }
  }, [isDialogOpen, isBlocked, dateFormat]);


  const handleAction = async () => {
    setIsSubmitting(true);
    const result = await setSystemBlockedAction(system.id, !isBlocked, blockReason, blockedDate);
    if (result.success) {
      toast({
        title: isBlocked ? 'Anlage entsperrt' : 'Anlage gesperrt',
        description: `Die Anlage "${system.name}" wurde erfolgreich ${isBlocked ? 'entsperrt' : 'gesperrt'}.`,
      });
      onActionSuccess?.();
    } else {
      toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || `Failed to ${isBlocked ? 'unblock' : 'block'} system.`,
      });
    }
    setIsSubmitting(false);
    setIsDialogOpen(false);
    setBlockReason('');
    setBlockedDate(new Date());
  };

  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value.replace(/[^0-9]/g, '');
      let formattedValue = value;
      if (value.length > 2) {
          formattedValue = `${'${value.slice(0,2)}'}.${'${value.slice(2)}'}`;
      }
      if (value.length > 4) {
          formattedValue = `${'${value.slice(0,2)}'}.${'${value.slice(2,4)}'}.${'${value.slice(4,8)}'}`;
      }
      setDateInputValue(formattedValue.slice(0, 10));

      if (value.length === 8) {
          const parsedDate = parse(value, 'ddMMyyyy', new Date());
          if (!isNaN(parsedDate.getTime())) {
              setBlockedDate(parsedDate);
              setSelectedDate(parsedDate);
              setDateInputValue(format(parsedDate, dateFormat));
          }
      }
  };

  const handleDateInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const parsedDate = parse(value, dateFormat, new Date());
    
    if (!isNaN(parsedDate.getTime())) {
      setBlockedDate(parsedDate);
      setSelectedDate(parsedDate);
      setDateInputValue(format(parsedDate, dateFormat));
    } else {
      // If still invalid, reset
      setBlockedDate(undefined);
      setSelectedDate(undefined);
      setDateInputValue('');
    }
  };

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className={cn(
                !isBlocked &&
                  'border-destructive/50 text-destructive hover:border-destructive/80 hover:bg-destructive/10 hover:text-destructive',
                isBlocked &&
                    'text-chart-2 border-chart-2/50 hover:border-chart-2/80 hover:bg-chart-2/10 hover:text-chart-2'
              )}
              onClick={() => setIsDialogOpen(true)}
            >
              {isBlocked ? <Unlock className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
              <span className="sr-only">{isBlocked ? i18n.unblock : i18n.block}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isBlocked ? 'Anlage in Betrieb nehmen' : 'Anlage außer Betrieb nehmen'}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isBlocked ? 'Anlage entsperren?' : 'Anlage sperren?'}</AlertDialogTitle>
            <AlertDialogDescription>
                {isBlocked 
                ? 'Das Entsperren dieser Anlage wird sie wieder in Betrieb nehmen. Ihr Status wird neu berechnet.'
                : 'Das Sperren dieser Anlage nimmt sie außer Betrieb. Sie können keine Prüfungen protokollieren, bis sie entsperrt ist.'
                }
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!isBlocked && (
            <div className="space-y-4">
                <div className="grid gap-2">
                    <Label htmlFor="blocked-date">Sperrdatum</Label>
                    <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <div className="relative">
                            <Input
                              id="blocked-date"
                              value={dateInputValue}
                              onChange={handleDateInputChange}
                              onBlur={handleDateInputBlur}
                              placeholder={dateFormat}
                              maxLength={10}
                              className="bg-input pr-10"
                            />
                            <PopoverTrigger asChild>
                               <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Open calendar">
                                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            </PopoverTrigger>
                        </div>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={selectedDate}
                                onSelect={setSelectedDate}
                                initialFocus
                            />
                            <div className="flex justify-end gap-2 p-2 border-t">
                                <Button variant="ghost" size="sm" onClick={() => setDatePickerOpen(false)}>{i18n.cancel}</Button>
                                <Button size="sm" onClick={() => {
                                if (selectedDate) {
                                    setBlockedDate(selectedDate);
                                    setDateInputValue(format(selectedDate, dateFormat));
                                }
                                setDatePickerOpen(false);
                                }}>
                                {i18n.ok}
                                </Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="block-reason">Grund für die Sperrung</Label>
                    <Textarea
                        maxLength={1000}
                        id="block-reason"
                        placeholder="z.B. Defekt, Wartung..."
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                    />
                    <div className="flex justify-end text-xs text-muted-foreground">
                        {blockReason.length} / 1000
                    </div>
                </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>{i18n.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleAction} disabled={isSubmitting} className={isBlocked ? 'bg-chart-2 hover:bg-chart-2/90' : 'bg-destructive hover:bg-destructive/90'}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isBlocked ? i18n.unblock : i18n.block}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
