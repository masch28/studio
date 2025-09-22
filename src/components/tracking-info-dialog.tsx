
'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle, Truck } from 'lucide-react';
import { getTrackingInfoAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { ScrollArea } from './ui/scroll-area';

interface TrackingInfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackingNumber: string;
  carrier: string;
}

export function TrackingInfoDialog({ open, onOpenChange, trackingNumber, carrier }: TrackingInfoDialogProps) {
  const { i18n } = useI18n();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackingData, setTrackingData] = useState<any>(null);

  useEffect(() => {
    if (open && trackingNumber) {
      const fetchTrackingInfo = async () => {
        setLoading(true);
        setError(null);
        setTrackingData(null);

        const result = await getTrackingInfoAction(trackingNumber);
        
        if (result.success) {
          setTrackingData(result.data);
        } else {
          setError(result.error || 'An unknown error occurred.');
        }
        setLoading(false);
      };
      fetchTrackingInfo();
    }
  }, [open, trackingNumber]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Sendungsstatus
          </DialogTitle>
          <DialogDescription>
            Status für Trackingnummer {trackingNumber} von {carrier}.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 min-h-[200px] flex items-center justify-center">
          {loading && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
          
          {error && (
            <div className="text-center text-destructive space-y-2">
              <AlertTriangle className="h-8 w-8 mx-auto" />
              <p className="font-semibold">Fehler bei der Abfrage</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {trackingData && (
            <ScrollArea className="h-64 w-full">
              <pre className="text-xs whitespace-pre-wrap p-2 bg-muted rounded-md">{JSON.stringify(trackingData, null, 2)}</pre>
            </ScrollArea>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Schließen</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
