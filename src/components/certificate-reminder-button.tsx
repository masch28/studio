
'use client';

import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Mail, Check, RotateCcw, Loader2 } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import type { Corporation, SupplierCertificate } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { getCertificateStatus } from '@/lib/utils';
import { markCertificateReminderSentAction } from '@/lib/actions';
import { useRefresh } from '@/hooks/use-refresh';
import { useState } from 'react';

interface CertificateReminderButtonProps {
    corporation: Corporation;
    certificate: SupplierCertificate;
}

export function CertificateReminderButton({ corporation, certificate }: CertificateReminderButtonProps) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { toast } = useToast();
  const { triggerRefresh } = useRefresh();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMailClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!corporation.internalContact?.email) {
      toast({
        variant: 'destructive',
        title: 'Fehler: Kein Ansprechpartner',
        description: `Für den Lieferanten ${corporation.name} ist kein interner Ansprechpartner mit E-Mail-Adresse hinterlegt.`,
      });
      return;
    }
    
    setIsSubmitting(true);
    const result = await markCertificateReminderSentAction(corporation.id, certificate.id);
    setIsSubmitting(false);

    if (!result.success) {
      toast({ variant: 'destructive', title: 'Fehler', description: result.message });
      return;
    }

    triggerRefresh();

    const { status, days } = getCertificateStatus(certificate.expiryDate);
    
    let subject = '';
    let body = '';

    if (status === 'expired') {
        subject = `Erinnerung: Abgelaufenes Zertifikat für Lieferant ${corporation.name}`;
        body = `
Hallo ${corporation.internalContact.name},

hiermit erinnern wir daran, dass ein Zertifikat des Lieferanten "${corporation.name}" abgelaufen ist. Bitte fordern Sie ein neues, gültiges Zertifikat an.

Details zum Zertifikat:
- Zertifikatstyp: ${certificate.type}
- Zertifikatsnummer: ${certificate.number || 'N/A'}
- Abgelaufen am: ${format(new Date(certificate.expiryDate), 'P', { locale })}

Vielen Dank,
QontrolX System
    `.trim();
    } else if (status === 'expiringSoon') {
        subject = `Erinnerung: Zertifikat für Lieferant ${corporation.name} läuft bald ab`;
        body = `
Hallo ${corporation.internalContact.name},

hiermit erinnern wir daran, dass ein Zertifikat des Lieferanten "${corporation.name}" bald abläuft. Bitte fordern Sie rechtzeitig ein neues, gültiges Zertifikat an.

Details zum Zertifikat:
- Zertifikatstyp: ${certificate.type}
- Zertifikatsnummer: ${certificate.number || 'N/A'}
- Läuft ab am: ${format(new Date(certificate.expiryDate), 'P', { locale })} (in ${days} Tagen)

Vielen Dank,
QontrolX System
    `.trim();
    } else {
        return;
    }
    
    const mailtoLink = `mailto:${corporation.internalContact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    window.location.href = mailtoLink;
  };

  const handleReset = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsSubmitting(true);
    const result = await markCertificateReminderSentAction(corporation.id, certificate.id, true); // true to reset
    setIsSubmitting(false);

    if (result.success) {
      triggerRefresh();
      toast({ title: 'Erinnerung zurückgesetzt' });
    } else {
      toast({ variant: 'destructive', title: 'Fehler', description: result.message });
    }
  }

  if (certificate.reminderSentAt) {
      return (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="text-green-600 cursor-default hover:bg-transparent hover:text-green-600"
            disabled
          >
            <Check className="mr-2 h-4 w-4" />
            Gesendet
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleReset} disabled={isSubmitting}>
             {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          </Button>
        </div>
      )
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleMailClick}
      disabled={isSubmitting}
      className="border-amber-500/50 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 hover:text-amber-800"
    >
      {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
      Erinnerung senden
    </Button>
  );
}
