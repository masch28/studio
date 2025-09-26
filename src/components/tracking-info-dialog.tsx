
'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle, Truck, CheckCircle, Package } from 'lucide-react';
import { getTrackingInfoAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { ScrollArea } from './ui/scroll-area';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

interface TrackingInfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackingNumber: string;
  carrier: string;
}

export function TrackingInfoDialog({ open, onOpenChange, trackingNumber, carrier }: TrackingInfoDialogProps) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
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

  const latestStatus = trackingData?.output?.completeTrackResults?.[0]?.trackResults?.[0]?.latestStatusDetail?.statusByLocale;
  const scanEvents = trackingData?.output?.completeTrackResults?.[0]?.trackResults?.[0]?.scanEvents || [];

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
            <div className="w-full">
              <div className="mb-4 p-3 bg-muted rounded-lg flex items-center gap-3">
                 {latestStatus === 'DELIVERED' ? <CheckCircle className="h-6 w-6 text-green-500" /> : <Package className="h-6 w-6 text-primary" />}
                 <div>
                    <p className="font-semibold">Aktueller Status:</p>
                    <p className="text-sm">{latestStatus || 'Informationen werden abgerufen...'}</p>
                 </div>
              </div>
               <ScrollArea className="h-64 w-full pr-4">
                <div className="relative pl-6">
                  {scanEvents.map((event: any, index: number) => (
                    <div key={index} className="relative pl-8 pb-8">
                       {index !== scanEvents.length - 1 && <div className="absolute left-3 top-2 h-full w-0.5 bg-border" />}
                       <div className="absolute left-0 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-background border-2 border-border">
                         <Package className="h-4 w-4 text-muted-foreground" />
                       </div>
                       <p className="font-medium text-sm">{event.eventDescription}</p>
                       {event.scanLocation && <p className="text-xs text-muted-foreground">{event.scanLocation.city}, {event.scanLocation.countryCode}</p>}
                       <p className="text-xs text-muted-foreground">{format(new Date(event.date), 'P p', {locale})}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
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
