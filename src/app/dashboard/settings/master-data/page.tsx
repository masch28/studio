

'use client';

import { Suspense, useState } from 'react';
import { Loader2, Ruler, Beaker, Tag, Truck, ShieldCheck, Award, Workflow } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { GaugeTypesSettings } from '@/components/gauge-types-settings';
import { MaterialsSettings } from '@/components/materials-settings';
import { LabelFormatsSettings } from '@/components/label-formats-settings';
import { ServiceProviderTypesSettings } from '@/components/service-provider-types-settings';
import { CertificateTypesSettings } from '@/components/certificate-types-settings';
import { CertifyingBodiesSettings } from '@/components/certifying-bodies-settings';
import { InspectionMethodsSettings } from '@/components/inspection-methods-settings';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

const SettingsNavLink = ({ id, label, icon: Icon, activeSection, onSectionClick }: { id: string; label: string; icon: React.ElementType; activeSection: string, onSectionClick: (id: string) => void; }) => {
    return (
      <button
        onClick={() => onSectionClick(id)}
        className={cn(
          "w-full flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors",
          activeSection === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
        )}
      >
        <Icon className="h-5 w-5" />
        {label}
      </button>
    );
};


function MasterDataContent() {
    const [activeSection, setActiveSection] = useState('gauge-types');
    const { i18n } = useI18n();

    const navigationItems = [
        { id: 'gauge-types', label: i18n.gaugeTypes, icon: Ruler, component: <GaugeTypesSettings /> },
        { id: 'inspection-methods', label: 'Prüfarten (Anlagen)', icon: Workflow, component: <InspectionMethodsSettings /> },
        { id: 'materials', label: 'Materialien', icon: Beaker, component: <MaterialsSettings /> },
        { id: 'label-formats', label: 'Etikettenformate', icon: Tag, component: <LabelFormatsSettings /> },
        { id: 'service-provider-types', label: 'Dienstleistertypen', icon: Truck, component: <ServiceProviderTypesSettings /> },
        { id: 'certificate-types', label: 'Zertifikatstypen', icon: ShieldCheck, component: <CertificateTypesSettings /> },
        { id: 'certifying-bodies', label: 'Zertifizierer', icon: Award, component: <CertifyingBodiesSettings /> },
    ];
    
    const handleSectionClick = (id: string) => {
        setActiveSection(id);
    };

    const activeComponent = navigationItems.find(item => item.id === activeSection)?.component;

    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">Stammdaten</h1>
                </div>
            </header>
            <main className="flex-1 grid md:grid-cols-[250px_1fr] overflow-hidden">
                <aside className="hidden h-full border-r md:block">
                    <div className="h-full p-4">
                         <nav className="flex flex-col space-y-1">
                            {navigationItems.map(item => (
                                <SettingsNavLink 
                                    key={item.id}
                                    id={item.id}
                                    label={item.label}
                                    icon={item.icon}
                                    activeSection={activeSection}
                                    onSectionClick={handleSectionClick}
                                />
                            ))}
                        </nav>
                    </div>
                </aside>
                <div className="overflow-auto p-4 sm:p-6">
                    <div className="min-w-0">
                         {activeComponent}
                    </div>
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
