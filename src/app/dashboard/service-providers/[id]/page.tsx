

'use client';
import { getCorporationById } from '@/lib/data';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Mail, Phone, User, Home } from 'lucide-react';
import { EditServiceProviderButton } from '@/components/edit-service-provider-button';
import { DeleteServiceProviderButton } from '@/components/delete-service-provider-button';
import type { Corporation } from '@/lib/types';
import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useI18n } from '@/hooks/use-i18n';


export default function ServiceProviderDetailPage() {
  const params = useParams<{ id: string }>();
  const [serviceProvider, setServiceProvider] = useState<Corporation | null>(null);
  const { hasPermission } = usePermissions();
  const { i18n } = useI18n();

  useEffect(() => {
    async function fetchCorporation() {
        const corpData = await getCorporationById(params.id);
        if(!corpData) {
            notFound();
        }
        setServiceProvider(corpData);
    }
    fetchCorporation();
  }, [params.id]);


  if (!serviceProvider) {
    return <div>Loading...</div>;
  }
  
  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/service-providers">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Service Providers</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{serviceProvider.name}</h1>
                <p className="text-sm text-muted-foreground">{i18n.serviceProviderDetails}</p>
            </div>
        </div>
        {hasPermission('canManageServiceProviders') && (
            <div className='flex items-center gap-2'>
                <EditServiceProviderButton serviceProvider={serviceProvider} />
                <DeleteServiceProviderButton serviceProviderId={serviceProvider.id} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
       <Card>
          <CardHeader>
            <CardTitle>{i18n.contactInfo}</CardTitle>
            <CardDescription>{i18n.primaryContactAndLocation.replace('{serviceProviderName}', serviceProvider.name)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.contactPerson}</p>
                    <p className="font-medium">{serviceProvider.contactPerson}</p>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.emailAddress}</p>
                    <a href={`mailto:${serviceProvider.email}`} className="font-medium text-primary hover:underline">
                        {serviceProvider.email}
                    </a>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.phoneNumber}</p>
                    <p className="font-medium">{serviceProvider.phone}</p>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Home className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.address}</p>
                    <p className="font-medium">{serviceProvider.address}</p>
                    <p className="font-medium">{serviceProvider.city}, {serviceProvider.state} {serviceProvider.zip}</p>
                </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
