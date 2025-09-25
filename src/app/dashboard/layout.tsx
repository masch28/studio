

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
  SidebarProvider,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { SlidersHorizontal, LayoutDashboard, Building, Calendar, Settings, Users, Wrench, FileText, Workflow, ClipboardCheck, Search, Loader2, Rss } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { PermissionsProvider } from '@/components/permissions-provider';
import { RefreshProvider } from '@/components/refresh-provider';
import type { Person } from '@/lib/types';
import { getPersonById, findGaugeByItemNumberAction } from '@/lib/actions';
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

function SidebarQuickSearch() {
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
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <SidebarMenuButton tooltip="Schnellsuche">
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

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
    const { i18n } = useI18n();
    const { hasPermission } = usePermissions();
    const [isClient, setIsClient] = React.useState(false);
    const pathname = usePathname();
    const [currentUser, setCurrentUser] = React.useState<Person | null>(null);
    
    React.useEffect(() => {
        setIsClient(true);
        // This is a mock implementation of fetching the current user.
        // In a real app, you'd get the user ID from a session.
        async function fetchUser() {
            const user = await getPersonById('person-1'); // Mocking user 'Markus Schmidt'
            setCurrentUser(user);
        }
        fetchUser();
    }, []);
    
    const getInitials = (name: string) => {
        if (!name) return '';
        const names = name.split(' ');
        if (names.length > 1) {
            return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    }
    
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
                    <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={pathname === '/dashboard/overview'} tooltip={i18n.overview}>
                        <Link href="/dashboard/overview">
                        <LayoutDashboard />
                        <span>{i18n.overview}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarQuickSearch />
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={pathname === '/dashboard'} tooltip={i18n.inventory}>
                        <Link href="/dashboard">
                        <SlidersHorizontal />
                        <span>{i18n.inventory}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/test-plans')} tooltip={i18n.testplans}>
                            <Link href="/dashboard/test-plans">
                                <ClipboardCheck />
                                <span>{i18n.testplans}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/audits')} tooltip={'Prüfungen'}>
                            <Link href="/dashboard/audits">
                                <ClipboardCheck />
                                <span>{'Prüfungen'}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={pathname === '/dashboard/service'} tooltip={i18n.service}>
                        <Link href="/dashboard/service">
                        <Wrench />
                        <span>{i18n.service}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/calendar')} tooltip={i18n.calendar}>
                        <Link href="/dashboard/calendar">
                        <Calendar />
                        <span>{i18n.calendar}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                    {isClient && (
                        <>
                            {hasPermission('canManageContracts') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/contracts')} tooltip={i18n.contracts}>
                                        <Link href="/dashboard/contracts">
                                        <FileText />
                                        <span>{i18n.contracts}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/workflow')} tooltip={i18n.workflow}>
                                    <Link href="/dashboard/workflow">
                                        <Workflow />
                                        <span>{i18n.workflow}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/quality-feed')} tooltip="Quality Feed">
                                    <Link href="/dashboard/quality-feed">
                                        <Rss />
                                        <span>Quality Feed</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            {hasPermission('canManageServiceProviders') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/service-providers')} tooltip={i18n.serviceProviders}>
                                    <Link href="/dashboard/service-providers">
                                    <Building />
                                    <span>{i18n.serviceProviders}</span>
                                    </Link>
                                </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {hasPermission('canManagePeople') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/people')} tooltip={i18n.people}>
                                    <Link href="/dashboard/people">
                                    <Users />
                                    <span>{i18n.people}</span>
                                    </Link>
                                </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {hasPermission('canAccessSettings') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/dashboard/settings')} tooltip={i18n.settings}>
                                    <Link href="/dashboard/settings">
                                    <Settings />
                                    <span>{i18n.settings}</span>
                                    </Link>
                                </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                        </>
                    )}
                </SidebarMenu>
                </SidebarContent>
                <SidebarFooter className="flex flex-col gap-2 p-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 rounded-md p-2 hover:bg-sidebar-accent group-data-[collapsible=icon]:p-1">
                            <Avatar className="h-8 w-8">
                            <AvatarImage src="https://picsum.photos/100/100" alt="User" data-ai-hint="user avatar" />
                            <AvatarFallback>{currentUser ? getInitials(currentUser.name) : '...'}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium text-sidebar-foreground group-data-[collapsible=icon]:hidden">{currentUser ? currentUser.name : 'Loading...'}</span>
                        </div>
                        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
                            <LanguageToggle />
                            <ThemeToggle />
                        </div>
                    </div>
                     <div className="text-center text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                        <div>Version {process.env.NEXT_PUBLIC_APP_VERSION} Prototype</div>
                        <div className='text-[10px]'>(c) M.Schmidt</div>
                    </div>
                </SidebarFooter>
            </Sidebar>
            <SidebarInset>
                {children}
            </SidebarInset>
        </SidebarProvider>
    )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <PermissionsProvider>
            <RefreshProvider>
                <DashboardLayoutContent>{children}</DashboardLayoutContent>
            </RefreshProvider>
        </PermissionsProvider>
    )
}
