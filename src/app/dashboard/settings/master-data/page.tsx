
'use client';

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Accordion } from '@/components/ui/accordion';
import { GaugeTypesSettings } from '@/components/gauge-types-settings';
import { MaterialsSettings } from '@/components/materials-settings';
import { LabelFormatsSettings } from '@/components/label-formats-settings';
import { ServiceProviderTypesSettings } from '@/components/service-provider-types-settings';

function MasterDataContent() {
    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">Stammdaten</h1>
                </div>
            </header>
            <main className="flex-1 overflow-auto p-4 sm:p-6">
                <div className="mx-auto max-w-4xl">
                     <Accordion type="multiple" defaultValue={['item-1', 'item-2', 'item-3', 'item-4']} className="w-full space-y-4">
                        <GaugeTypesSettings />
                        <MaterialsSettings />
                        <LabelFormatsSettings />
                        <ServiceProviderTypesSettings />
                    </Accordion>
                </div>
            </main>
        </div>
    );
}

export default function MasterDataPage() {
    return (
        <Suspense fallback={<div className="flex h-svh w-full items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
            <MasterDataContent />
        </Suspense>
    );
}
