
'use client';
import { getAllCorporations } from '@/lib/data';
import { ServiceProviderTable } from '@/components/service-provider-table';
import { AddServiceProviderButton } from '@/components/add-service-provider-button';
import { usePermissions } from '@/hooks/use-permissions';
import { useState, useEffect } from 'react';
import type { Corporation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';


export default function ServiceProvidersPage() {
  const [serviceProviders, setServiceProviders] = useState<Corporation[]>([]);
  const { hasPermission } = usePermissions();
  const { i18n } = useI18n();

  useEffect(() => {
    getAllCorporations().then(setServiceProviders);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{i18n.serviceProviders}</h1>
        {hasPermission('canManageServiceProviders') && (
            <div className="flex items-center gap-2">
                <AddServiceProviderButton />
            </div>
        )}
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <ServiceProviderTable serviceProviders={serviceProviders} />
      </main>
    </div>
  );
}

    