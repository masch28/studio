
'use client';

import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Mail, Check } from 'lucide-react';
import type { PlantSystem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { markSystemNotificationSentAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { de, enUS } from 'date-fns/locale';


interface SystemEmailNotificationButtonProps {
    system: PlantSystem;
    onActionSuccess?: () => void;
}

export function SystemEmailNotificationButton({ system, onActionSuccess }: SystemEmailNotificationButtonProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  const handleMailClick = async (e: React.MouseEvent) => {
    e.preventDefault();

    if (!system.responsible?.email) {
        toast({
            variant: 'destructive',
            title: 'Fehler',
            description: `Für die Anlage "${system.name}" ist kein Verantwortlicher mit E-Mail-Adresse hinterlegt.`,
        });
        return;
    }

    const isOverdue = system.status === 'Overdue';
    let emailSubject: string;
    let emailBody: string;

    if (language === 'de') {
        emailSubject = `Anlagenprüfung ${isOverdue ? 'überfällig' : 'bald fällig'}: ${system.name}`;
        emailBody = `Hallo ${system.responsible.name},

dies ist eine Erinnerung, dass die folgende Anlage zur Prüfung ${isOverdue ? 'überfällig ist' : 'bald fällig ist'}:

- Anlage: ${system.name}
- Interne ID: ${system.internalId}
- Standort: ${system.location}
- Letzte Prüfung: ${format(new Date(system.lastInspectionDate), 'P', { locale })}
- Nächste Prüfung fällig: ${format(new Date(system.nextInspectionDate), 'P', { locale })}

Bitte planen Sie die Prüfung so bald wie möglich.

Vielen Dank,
QontrolX System
`;
    } else {
        emailSubject = `System Inspection ${isOverdue ? 'Overdue' : 'Due Soon'}: ${system.name}`;
        emailBody = `Hello ${system.responsible.name},

This is a reminder that the following system is ${isOverdue ? 'overdue for' : 'due soon for'} inspection:

- System: ${system.name}
- Internal ID: ${system.internalId}
- Location: ${system.location}
- Last Inspection: ${format(new Date(system.lastInspectionDate), 'P', { locale })}
- Next Inspection Due: ${format(new Date(system.nextInspectionDate), 'P', { locale })}

Please schedule the inspection as soon as possible.

Thank you,
QontrolX System
`;
    }
    
    const mailtoLink = `mailto:${system.responsible.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

    const result = await markSystemNotificationSentAction(system.id);
    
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
      {system.notificationsSent > 0 ? (
        <>
            <Mail className="mr-2 h-4 w-4" />
            Erinnerung senden an {system.responsible?.name}
        </>
      ) : (
        <>
            <Mail className="mr-2 h-4 w-4" />
            E-Mail-Erinnerung an {system.responsible?.name}
        </>
      )}
    </Button>
  );
}
