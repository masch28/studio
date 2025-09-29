
'use client';

import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Mail, Check } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { markNotificationSentAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { de, enUS } from 'date-fns/locale';


interface EmailNotificationButtonProps {
    gauge: Gauge;
    onActionSuccess?: () => void;
}

export function EmailNotificationButton({ gauge, onActionSuccess }: EmailNotificationButtonProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const handleMailClick = async (e: React.MouseEvent) => {
    e.preventDefault();

    const isOverdue = gauge.status === 'Overdue';
    let emailSubject: string;
    let emailBody: string;

    if (language === 'de') {
        emailSubject = `Prüfmittelkalibrierung ${isOverdue ? 'überfällig' : 'bald fällig'}: ${gauge.name}`;
        emailBody = `
Hallo ${gauge.responsible.name},

dies ist eine Erinnerung, dass das folgende Prüfmittel zur Kalibrierung ${isOverdue ? 'überfällig ist' : 'bald fällig ist'}:

- Name: ${gauge.name}
- Seriennummer: ${gauge.serialNumber}
- Prüfmittel-Nr.: ${gauge.itemNumber}
- Lieferant: ${gauge.supplier}
- Letzte Kalibrierung: ${format(new Date(gauge.lastCalibrationDate), 'P', { locale })}
- Nächste Kalibrierung fällig: ${format(new Date(gauge.nextCalibrationDate), 'P', { locale })}
- Standort: ${gauge.location}

Bitte planen Sie die Kalibrierung so bald wie möglich.

Vielen Dank,
QontrolX System
        `.trim().replace(/^\s+/gm, '');
    } else {
        emailSubject = `Gauge Calibration ${isOverdue ? 'Overdue' : 'Due Soon'}: ${gauge.name}`;
        emailBody = `
Hello ${gauge.responsible.name},

This is a reminder that the following gauge is ${isOverdue ? 'overdue for' : 'due soon for'} calibration:

- Name: ${gauge.name}
- Serial Number: ${gauge.serialNumber}
- Item Number: ${gauge.itemNumber}
- Supplier: ${gauge.supplier}
- Last Calibration: ${format(new Date(gauge.lastCalibrationDate), 'P', { locale })}
- Next Calibration Due: ${format(new Date(gauge.nextCalibrationDate), 'P', { locale })}
- Location: ${gauge.location}

Please schedule calibration as soon as possible.

Thank you,
QontrolX System
        `.trim().replace(/^\s+/gm, '');
    }
    
    const mailtoLink = `mailto:${gauge.responsible.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

    const result = await markNotificationSentAction(gauge.id);
    
    if (result.success) {
      toast({
        title: i18n.notificationLogged,
        description: i18n.notificationLoggedDescription,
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
            {i18n.sendReminderTo} {gauge.responsible.name}
        </>
      ) : (
        <>
            <Mail className="mr-2 h-4 w-4" />
            {i18n.emailReminderTo} {gauge.responsible.name}
        </>
      )}
    </Button>
  );
}
