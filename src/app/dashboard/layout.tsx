

'use client';

import * as React from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { SlidersHorizontal, LayoutDashboard, Building, Calendar, Settings, Users, Wrench, FileText, Workflow, ClipboardCheck, Search, Loader2, ShieldAlert, Calculator, Download, Database, Star, ShieldCheck as ShieldCheckIcon, HardHat } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { PermissionsProvider } from '@/components/permissions-provider';
import { RefreshProvider } from '@/components/refresh-provider';
import { useRefresh } from '@/hooks/use-refresh';
import type { Person, License } from '@/lib/types';
import { getPersonById, findGaugeByItemNumberAction, getLicense } from '@/lib/actions';
import { useActionState, useState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';

function QontrolXLogo() {
    return (
        <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-7 text-primary"
            >
            <path
                d="M14 25.5C20.352 25.5 25.5 20.352 25.5 14C25.5 7.648 20.352 2.5 14 2.5C7.648 2.5 2.5 7.648 2.5 14C2.5 20.352 7.648 25.5 14 25.5Z"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M18 19L22.5 24.5"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

function SearchForm() {
    const { pending } = useFormStatus();
    const [inputValue, setInputValue] = useState('');

    useEffect(() => {
        if (!pending) {
            setInputValue('');
        }
    }, [pending]);
    
    return (
        <div className="relative">
            <Input
                name="itemNumber"
                placeholder="PM-Nummer..."
                className="h-8"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                autoComplete="off"
            />
            {pending && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
    );
}

function SidebarQuickSearch({ disabled }: { disabled: boolean }) {
  'use client';
  const [state, formAction] = useActionState(findGaugeByItemNumberAction, undefined);
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);


  useEffect(() => {
    if (state?.success && state.gaugeId) {
      router.push(`/dashboard/gauges/${state.gaugeId}`);
    }
  }, [state, router]);

  // Close the collapsible on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} disabled={disabled}>
      <CollapsibleTrigger asChild disabled={disabled}>
        <SidebarMenuButton tooltip="Schnellsuche" disabled={disabled}>
            <Search />
            <span>Schnellsuche</span>
        </SidebarMenuButton>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <form action={formAction} className="px-3 pt-1 pb-2 space-y-2">
            <SearchForm />
            {state?.error && <p className="text-xs text-destructive px-1">{state.error}</p>}
        </form>
      </CollapsibleContent>
    </Collapsible>
  )
}

function LicenseLockScreen({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    return (
         <div className="flex h-svh w-full flex-col items-center justify-center gap-4 bg-background p-8 text-center">
            <ShieldAlert className="h-16 w-16 text-destructive" />
            <h1 className="text-2xl font-bold">Lizenz erforderlich</h1>
            <p className="max-w-md text-muted-foreground">
                Für den Zugriff auf diese Anwendung ist eine aktive Lizenz erforderlich. Bitte geben Sie in den Einstellungen einen gültigen Lizenzschlüssel ein, um fortzufahren.
            </p>
            <Button onClick={() => router.push('/dashboard/settings?tab=license')}>
                <Settings className="mr-2 h-4 w-4" />
                Zu den Einstellungen
            </Button>
            {children}
        </div>
    )
}

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
    const { i18n } = useI18n();
    const { hasPermission, licenseTier, isLicenseActive, role: currentUserRole } = usePermissions();
    const { refreshKey } = useRefresh();
    const [isClient, setIsClient] = React.useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const [currentUser, setCurrentUser] = React.useState<Person | null>(null);
    
    React.useEffect(() => {
        setIsClient(true);
        // This is a mock implementation of fetching the current user.
        // In a real app, you'd get the user ID from a session.
        async function fetchUser() {
            const user = await getPersonById('person-1') // Mocking user 'Markus Schmidt'
            setCurrentUser(user);
        }
        fetchUser();
    }, [refreshKey]);
    
    const getInitials = (name: string) => {
        if (!name) return '';
        const names = name.split(' ');
        if (names.length > 1) {
            return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    }

    // Redirect 'Customer' role to calculator if they are not there
    React.useEffect(() => {
        if (currentUserRole === 'Customer' && !pathname.startsWith('/dashboard/calculator')) {
            router.replace('/dashboard/calculator');
        }
    }, [currentUserRole, pathname, router]);

    const proFeaturesDisabled = licenseTier !== 'Pro';
    
    const isCustomerRole = currentUserRole === 'Customer';

    return (
        <SidebarProvider>
            <Sidebar className='print:hidden' collapsible="icon">
                <SidebarHeader className="p-4">
                <div className="flex items-center gap-3">
                    <QontrolXLogo />
                    <div className="group-data-[collapsible=icon]:hidden">
                        <span className="font-headline text-xl font-semibold tracking-tight">QontrolX</span>
                        <p className="text-xs font-light text-muted-foreground tracking-wider">QUALITYSOFT</p>
                    </div>
                </div>
                </SidebarHeader>
                <SidebarContent>
                <SidebarMenu>
                     {!isCustomerRole && (
                     <>
                        <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname === '/dashboard/overview'} tooltip={i18n.overview} disabled={!isLicenseActive || proFeaturesDisabled}>
                            <Link href="/dashboard/overview" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                            <LayoutDashboard />
                            <span>{i18n.overview}</span>
                            </Link>
                        </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarQuickSearch disabled={!isLicenseActive} />
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname === '/dashboard'} tooltip={i18n.inventory} disabled={!isLicenseActive}>
                            <Link href="/dashboard" aria-disabled={!isLicenseActive}>
                            <SlidersHorizontal />
                            <span>{i18n.inventory}</span>
                            </Link>
                        </SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/systems')} tooltip={"Anlageninventar"} disabled={!isLicenseActive || proFeaturesDisabled}>
                                <Link href="/dashboard/systems" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                    <HardHat />
                                    <span>Anlageninventar</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/test-plans')} tooltip={i18n.testplans} disabled={!isLicenseActive || proFeaturesDisabled}>
                                <Link href="/dashboard/test-plans" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                    <ClipboardCheck />
                                    <span>{i18n.testplans}</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/audits')} tooltip={'Prüfungen'} disabled={!isLicenseActive || proFeaturesDisabled}>
                                <Link href="/dashboard/audits" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                    <ClipboardCheck />
                                    <span>{'Prüfungen'}</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname === '/dashboard/service'} tooltip={i18n.service} disabled={!isLicenseActive || proFeaturesDisabled}>
                            <Link href="/dashboard/service" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                            <Wrench />
                            <span>{i18n.service}</span>
                            </Link>
                        </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/calendar')} tooltip={i18n.calendar} disabled={!isLicenseActive || proFeaturesDisabled}>
                            <Link href="/dashboard/calendar" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                            <Calendar />
                            <span>{i18n.calendar}</span>
                            </Link>
                        </SidebarMenuButton>
                        </SidebarMenuItem>
                    </>
                    )}

                    <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/calculator')} tooltip={i18n.calculator} disabled={!isLicenseActive}>
                            <Link href="/dashboard/calculator" aria-disabled={!isLicenseActive}>
                                <Calculator />
                                <span>{i18n.calculator}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     
                    {isClient && !isCustomerRole && (
                        <>
                            {hasPermission('canManageContracts') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/contracts')} tooltip={i18n.contracts} disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <Link href="/dashboard/contracts" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <FileText />
                                        <span>{i18n.contracts}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                             <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/settings/master-data')} tooltip={i18n.masterData} disabled={!isLicenseActive}>
                                    <Link href="/dashboard/settings/master-data" aria-disabled={!isLicenseActive}>
                                    <Database />
                                    <span>{i18n.masterData}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/workflow')} tooltip={i18n.workflow} disabled={!isLicenseActive || proFeaturesDisabled}>
                                    <Link href="/dashboard/workflow" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <Workflow />
                                        <span>{i18n.workflow}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             {hasPermission('canManageServiceProviders') && (
                                <>
                                <SidebarMenuItem>
                                    <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/supplier-evaluation')} tooltip={i18n.supplierEvaluation} disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <Link href="/dashboard/supplier-evaluation" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <Star />
                                        <span>{i18n.supplierEvaluation}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                                <SidebarMenuItem>
                                    <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/supplierevaluationworkflow')} tooltip={i18n.supplierevaluationworkflow} disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <Link href="/dashboard/supplier-evaluation-workflow" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                            <Workflow />
                                            <span>{i18n.supplierevaluationworkflow}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                                 <SidebarMenuItem>
                                    <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/certificate-audit')} tooltip={i18n.certificateaudit} disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <Link href="/dashboard/certificate-audit" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                        <ShieldCheckIcon />
                                        <span>{i18n.certificateaudit}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                                </>
                            )}
                            {hasPermission('canManageServiceProviders') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/service-providers')} tooltip={i18n.serviceProviders} disabled={!isLicenseActive || proFeaturesDisabled}>
                                    <Link href="/dashboard/service-providers" aria-disabled={!isLicenseActive || proFeaturesDisabled}>
                                    <Building />
                                    <span>{i18n.serviceProviders}</span>
                                    </Link>
                                </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                        </>
                    )}
                </SidebarMenu>
                </SidebarContent>
                <SidebarFooter className="flex flex-col gap-2 p-2">
                    <div className="flex items-center justify-between p-2 rounded-md hover:bg-sidebar-accent group-data-[collapsible=icon]:p-1">
                        <div className="flex items-center gap-2 overflow-hidden">
                             <Avatar className="h-8 w-8">
                                <AvatarImage src="https://picsum.photos/100/100" alt="User" data-ai-hint="user avatar" />
                                <AvatarFallback>{currentUser ? getInitials(currentUser.name) : '...'}</AvatarFallback>
                            </Avatar>
                            <div className="flex-grow truncate group-data-[collapsible=icon]:hidden">
                                <p className="text-sm font-semibold text-sidebar-foreground truncate">{currentUser ? currentUser.name : 'Loading...'}</p>
                                <p className="text-[10px] text-muted-foreground truncate">{currentUser ? currentUser.email : '...'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
                            <Button variant="ghost" size="icon" asChild className="h-8 w-8 group-data-[collapsible=icon]:h-9 group-data-[collapsible=icon]:w-9">
                                <Link href="/dashboard/settings">
                                    <Settings className="h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    </div>
                     <div className="flex items-center justify-between group-data-[collapsible=icon]:hidden">
                        <LanguageToggle />
                        <ThemeToggle />
                    </div>
                     <div className="text-center text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                        <div>Version 0.3.8 Prototype</div>
                        <div className='text-[10px]'>(c) M.Schmidt</div>
                    </div>
                </SidebarFooter>
            </Sidebar>
            <SidebarInset>
                {licenseTier === 'Inactive' && !pathname.startsWith('/dashboard/settings') ? (
                     <LicenseLockScreen />
                ) : (
                     children
                )}
            </SidebarInset>
        </SidebarProvider>
    )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <RefreshProvider>
            <PermissionsProvider>
                <DashboardLayoutContent>{children}</DashboardLayoutContent>
            </PermissionsProvider>
        </RefreshProvider>
    )
}
