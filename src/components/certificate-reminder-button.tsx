
'use client';

import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Mail } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';
import type { Corporation, SupplierCertificate } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { getCertificateStatus } from '@/lib/utils';

interface CertificateReminderButtonProps {
    corporation: Corporation;
    certificate: SupplierCertificate;
}

export function CertificateReminderButton({ corporation, certificate }: CertificateReminderButtonProps) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const { toast } = useToast();

  const handleMailClick = (e: React.MouseEvent) => {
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
        // Should not happen as button is only shown for expired/expiring
        return;
    }
    
    const mailtoLink = `mailto:${corporation.internalContact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    window.location.href = mailtoLink;
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleMailClick}
      className="border-amber-500/50 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 hover:text-amber-800"
    >
      <Mail className="mr-2 h-4 w-4" />
      Erinnerung senden
    </Button>
  );
}

