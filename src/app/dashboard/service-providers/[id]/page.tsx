
'use client';
import { getCorporationById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Mail, Phone, User, Home, Loader2, Info, Globe, Type, Banknote, FileArchive } from 'lucide-react';
import { EditServiceProviderButton } from '@/components/edit-service-provider-button';
import { DeleteServiceProviderButton } from '@/components/delete-service-provider-button';
import type { Corporation, CorporationStatus } from '@/lib/types';
import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';


export default function ServiceProviderDetailPage() {
  const params = useParams<{ id: string }>();
  const [corporation, setCorporation] = useState<Corporation | null>(null);
  const { hasPermission } = usePermissions();
  const { i18n, language } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const corpData = await getCorporationById(params.id);
        if(!corpData) {
            notFound();
        }
        setCorporation(corpData);
        setLoading(false);
    }
    fetchData();
  }, [params.id, refreshKey]);


  if (loading || !corporation) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const status = corporation.status as CorporationStatus;
  const variant = status === 'Active' ? 'secondary' : status === 'Inactive' ? 'outline' : 'default';
  const translatedStatus = i18n[status.toLowerCase() as keyof typeof i18n] || status;
  const translatedType = corporation.type ? (i18n[corporation.type.toLowerCase() as keyof typeof i18n] || corporation.type) : null;

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/service-providers">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Corporations</span>
                </Link>
            </Button>
            <div>
                <div className="flex items-center gap-3">
                    <h1 className="text-xl font-semibold tracking-tight">{corporation.name}</h1>
                    <Badge variant={variant}>{translatedStatus}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{i18n.corporationDetails}</p>
            </div>
        </div>
        {hasPermission('canManageServiceProviders') && (
            <div className='flex items-center gap-2'>
                <EditServiceProviderButton serviceProvider={corporation} onActionSuccess={triggerRefresh} />
                <DeleteServiceProviderButton serviceProviderId={corporation.id} onActionSuccess={triggerRefresh} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
       <Card>
          <CardHeader>
            <CardTitle>{i18n.contactInfo}</CardTitle>
            <CardDescription>{i18n.primaryContactAndLocation.replace('{corporationName}', corporation.name)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             {corporation.type && translatedType && (
                 <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                    <Type className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">{i18n.serviceProviderType}</p>
                        <p className="font-medium">{translatedType}</p>
                    </div>
                </div>
             )}
            {corporation.type === 'Spedition' && corporation.standardInsuranceAmount && (
                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                    <Banknote className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">{i18n.standardInsuranceAmount}</p>
                        <p className="font-medium">
                            {new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', {
                                style: 'currency',
                                currency: 'EUR',
                            }).format(corporation.standardInsuranceAmount)}
                        </p>
                    </div>
                </div>
            )}
             {corporation.accreditationUrl && (
                <div className="space-y-1">
                    <p className="text-sm text-muted-foreground pl-1">Akkreditierungsurkunde</p>
                    <a
                        href={corporation.accreditationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-3 rounded-lg border bg-background hover:bg-accent/50"
                    >
                        <div className="flex items-center gap-3">
                            <FileArchive className="h-5 w-5 text-primary flex-shrink-0" />
                            <span className="text-sm font-medium text-primary hover:underline">Akkreditierungsurkunde anzeigen</span>
                        </div>
                    </a>
                </div>
             )}
            {corporation.contactPerson && (
                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                    <User className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">{i18n.contactPerson}</p>
                        <p className="font-medium">{corporation.contactPerson}</p>
                    </div>
                </div>
            )}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {corporation.email && (
                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <Mail className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">{i18n.emailAddress}</p>
                            <a href={`mailto:${corporation.email}`} className="font-medium text-primary hover:underline">
                                {corporation.email}
                            </a>
                        </div>
                    </div>
                )}
                {corporation.website && (
                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <Globe className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-muted-foreground">{i18n.website}</p>
                            <a href={corporation.website} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                                {corporation.website}
                            </a>
                        </div>
                    </div>
                )}
             </div>
             {corporation.phone && (
                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                    <Phone className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">{i18n.phoneNumber}</p>
                        <p className="font-medium">{corporation.phone}</p>
                    </div>
                </div>
            )}
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Home className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.address}</p>
                    <p className="font-semibold">{corporation.zip} {corporation.city}</p>
                    <p className="font-medium text-muted-foreground">{corporation.address}</p>
                </div>
            </div>
             {corporation.notes && (
                <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
                    <Info className="h-5 w-5 text-muted-foreground mt-1" />
                    <div>
                        <p className="text-sm text-muted-foreground">{i18n.notes}</p>
                        <p className="font-medium whitespace-pre-wrap">{corporation.notes}</p>
                    </div>
                </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
