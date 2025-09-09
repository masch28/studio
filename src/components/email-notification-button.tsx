'use client';

import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Mail, Check } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { markNotificationSentAction } from '@/lib/actions';

interface EmailNotificationButtonProps {
    gauge: Gauge;
    onActionSuccess?: () => void;
}

export function EmailNotificationButton({ gauge, onActionSuccess }: EmailNotificationButtonProps) {
  const { toast } = useToast();

  const handleMailClick = async (e: React.MouseEvent) => {
    e.preventDefault();

    const isOverdue = gauge.status === 'Overdue';
    const emailSubject = `Gauge Calibration ${isOverdue ? 'Overdue' : 'Due Soon'}: ${gauge.name}`;
    const emailBody = `
Hello ${gauge.responsible.name},

This is a reminder that the following gauge is ${isOverdue ? 'overdue for' : 'due soon for'} calibration:

- Name: ${gauge.name}
- Serial Number: ${gauge.serialNumber}
- Item Number: ${gauge.itemNumber}
- Supplier: ${gauge.supplier}
- Last Calibration: ${format(new Date(gauge.lastCalibrationDate), 'PPP')}
- Next Calibration Due: ${format(new Date(gauge.nextCalibrationDate), 'PPP')}
- Location: ${gauge.location}

Please schedule calibration as soon as possible.

Thank you,
GaugeWise System
    `.trim().replace(/^\s+/gm, '');
    
    const mailtoLink = `mailto:${gauge.responsible.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

    const result = await markNotificationSentAction(gauge.id);
    
    if (result.success) {
      toast({
        title: 'Notification Logged',
        description: 'The email client has been opened to send a notification.',
      });
      onActionSuccess?.();
      window.location.href = mailtoLink;
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message || 'Failed to log email notification.',
      });
    }
  };

  return (
    <Button
      onClick={handleMailClick}
      className="w-full"
    >
      {gauge.notificationsSent > 0 ? (
        <>
            <Mail className="mr-2 h-4 w-4" />
            Send Reminder to {gauge.responsible.name}
        </>
      ) : (
        <>
            <Mail className="mr-2 h-4 w-4" />
            Email Reminder to {gauge.responsible.name}
        </>
      )}
    </Button>
  );
}
