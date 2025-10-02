
'use client';

import { Suspense, useState, useEffect } from 'react';
import { Loader2, Ruler, Beaker, Tag, Truck } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Accordion } from '@/components/ui/accordion';
import { GaugeTypesSettings } from '@/components/gauge-types-settings';
import { MaterialsSettings } from '@/components/materials-settings';
import { LabelFormatsSettings } from '@/components/label-formats-settings';
import { ServiceProviderTypesSettings } from '@/components/service-provider-types-settings';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/use-i18n';

const SettingsNavLink = ({ id, label, icon: Icon, activeSection, onSectionClick }: { id: string; label: string; icon: React.ElementType; activeSection: string, onSectionClick: (id: string) => void; }) => {
    return (
      <a
        href={`#${id}`}
        onClick={(e) => {
            e.preventDefault();
            onSectionClick(id);
        }}
        className={cn(
          "w-full flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors",
          activeSection === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
        )}
      >
        <Icon className="h-5 w-5" />
        {label}
      </a>
    );
};


function MasterDataContent() {
    const [activeSection, setActiveSection] = useState('gauge-types');
    const { i18n } = useI18n();

    const navigationItems = [
        { id: 'gauge-types', label: i18n.manageGaugeTypes, icon: Ruler },
        { id: 'materials', label: 'Materialien verwalten', icon: Beaker },
        { id: 'label-formats', label: 'Etikettenformate verwalten', icon: Tag },
        { id: 'service-provider-types', label: 'Dienstleistertypen verwalten', icon: Truck },
    ];
    
    const handleSectionClick = (id: string) => {
        setActiveSection(id);
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setActiveSection(entry.target.id);
                }
            });
        }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });

        const sections = navigationItems.map(item => document.getElementById(item.id));
        sections.forEach(section => {
            if (section) observer.observe(section);
        });

        return () => {
            sections.forEach(section => {
                if (section) observer.unobserve(section);
            });
        };
    }, [navigationItems]);


    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">Stammdaten</h1>
                </div>
            </header>
            <main className="flex-1 overflow-auto p-4 sm:p-6">
                <div className="grid md:grid-cols-[250px_1fr] gap-8">
                    <aside className="hidden md:block">
                        <nav className="flex flex-col space-y-1 sticky top-20">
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
                    </aside>
                    <div className="min-w-0">
                         <Accordion type="multiple" defaultValue={['item-1', 'item-2', 'item-3', 'item-4']} className="w-full space-y-4">
                            <div id="gauge-types"><GaugeTypesSettings /></div>
                            <div id="materials"><MaterialsSettings /></div>
                            <div id="label-formats"><LabelFormatsSettings /></div>
                            <div id="service-provider-types"><ServiceProviderTypesSettings /></div>
                        </Accordion>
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
