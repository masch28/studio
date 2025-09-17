

'use client';

import * as React from 'react';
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
import { SlidersHorizontal, LayoutDashboard, Building, Calendar, Settings, Users, Wrench, FileText, Workflow, ClipboardCheck } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';
import { useI18n } from '@/hooks/use-i18n';
import { usePermissions } from '@/hooks/use-permissions';
import { PermissionsProvider } from '@/components/permissions-provider';
import { RefreshProvider } from '@/components/refresh-provider';

function QSEIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className="text-primary"
    >
      <path fillRule="evenodd" clipRule="evenodd" d="M14.9988 15.3423L18.3951 18.7386L17.2638 19.8699L13.8675 16.4736C12.833 17.1528 11.6033 17.5424 10.2912 17.5424C7.38995 17.5424 5.04236 15.1948 5.04236 12.2935C5.04236 9.39226 7.38995 7.04468 10.2912 7.04468C13.1924 7.04468 15.54 9.39226 15.54 12.2935C15.54 13.6056 15.1504 14.8353 14.9988 15.3423ZM8.32431 12.2935C8.32431 13.3768 9.20801 14.2605 10.2912 14.2605C11.3745 14.2605 12.2582 13.3768 12.2582 12.2935C12.2582 11.2103 11.3745 10.3266 10.2912 10.3266C9.20801 10.3266 8.32431 11.2103 8.32431 12.2935Z" />
      <path d="M9.46132 11.8346L10.2912 12.6645L11.5547 11.401" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path fillRule="evenodd" clipRule="evenodd" d="M21.7379 13.3134L22.9992 12.6393V11.252L21.7379 10.5779L21.141 9.36293L22.0463 8.24355L21.0505 7.24778L19.9311 8.15309L18.7161 7.55621L18.042 6.29492H16.6545L15.9804 7.55621L14.7654 8.15309L13.646 7.24778L12.6502 8.24355L13.5555 9.36293L13.1741 10.1558C13.0901 10.3266 13.0135 10.4952 12.9461 10.6627C12.593 10.559 12.2325 10.4768 11.8594 10.4221L11.8573 10.4221L11.8573 8.8631L10.2912 8.15309L8.72516 8.8631V10.4221C8.35201 10.4768 7.99157 10.559 7.63842 10.6627L6.82594 10.1558L6.44453 9.36293L7.34984 8.24355L6.35407 7.24778L5.23469 8.15309L4.01974 7.55621L3.34563 6.29492H1.95801L1.2839 7.55621L0.0689476 8.15309L1.18833 7.24778L0.192557 8.24355L1.09787 9.36293L0.500977 10.5779L1.76226 11.252V12.6393L0.500977 13.3134L1.09787 14.5284L0.192557 15.6478L1.18833 16.6435L0.0689476 15.7382L1.2839 16.3351L1.95801 17.5964H3.34563L4.01974 16.3351L5.23469 15.7382L6.35407 16.6435L7.34984 15.6478L6.44453 14.5284L6.82594 13.7355C7.17325 13.3438 7.55465 12.9922 7.96229 12.686C8.08511 12.8763 8.22935 13.0562 8.39237 13.2237C8.11873 13.6288 7.91571 14.0768 7.78788 14.558L7.06641 15.7382L8.28136 16.3351L8.95547 17.5964H10.3431L11.0172 16.3351L11.8573 15.8943V17.5964H13.4234V15.8943L14.2635 16.3351L14.9376 17.5964H16.3252L17.0014 16.3351L18.2164 15.7382L17.5372 14.558C17.5137 14.5126 17.4912 14.4674 17.4695 14.4228C17.9355 14.1558 18.3695 13.8378 18.7612 13.4736L20.0886 14.801L21.0505 13.8391L19.9311 12.7218L21.141 12.1249L21.7379 13.3134Z"/>
    </svg>
  );
}

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
    const { i18n } = useI18n();
    const { hasPermission } = usePermissions();
    const [isClient, setIsClient] = React.useState(false);
    
    React.useEffect(() => {
        setIsClient(true);
    }, []);
    
    return (
        <SidebarProvider>
            <Sidebar>
                <SidebarHeader className="p-4">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0">
                    <QSEIcon />
                    </Button>
                    <div className="flex flex-col">
                    <span className="font-headline text-lg font-semibold tracking-tight">{i18n.gaugeWise}</span>
                    </div>
                </div>
                </SidebarHeader>
                <SidebarContent>
                <SidebarMenu>
                    <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                        <Link href="/dashboard/overview">
                        <LayoutDashboard />
                        <span>{i18n.overview}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                        <Link href="/dashboard">
                        <SlidersHorizontal />
                        <span>{i18n.inventory}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild>
                            <Link href="/dashboard/test-plans">
                                <ClipboardCheck />
                                <span>{i18n.testplans}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuButton asChild>
                            <Link href="/dashboard/audits">
                                <ClipboardCheck />
                                <span>{i18n.specialaudits}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                        <Link href="/dashboard/service">
                        <Wrench />
                        <span>{i18n.service}</span>
                        </Link>
                    </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                    <SidebarMenuButton asChild>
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
                                    <SidebarMenuButton asChild>
                                        <Link href="/dashboard/contracts">
                                        <FileText />
                                        <span>{i18n.contracts}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild>
                                    <Link href="/dashboard/workflow">
                                        <Workflow />
                                        <span>{i18n.workflow}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            {hasPermission('canManageServiceProviders') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild>
                                    <Link href="/dashboard/service-providers">
                                    <Building />
                                    <span>{i18n.serviceProviders}</span>
                                    </Link>
                                </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {hasPermission('canManagePeople') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild>
                                    <Link href="/dashboard/people">
                                    <Users />
                                    <span>{i18n.people}</span>
                                    </Link>
                                </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {hasPermission('canAccessSettings') && (
                                <SidebarMenuItem>
                                <SidebarMenuButton asChild>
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
                        <div className="flex items-center gap-2 rounded-md p-2 hover:bg-sidebar-accent">
                            <Avatar className="h-8 w-8">
                            <AvatarImage src="https://picsum.photos/100/100" alt="User" data-ai-hint="user avatar" />
                            <AvatarFallback>JD</AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium text-sidebar-foreground">John Doe</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <LanguageToggle />
                            <ThemeToggle />
                        </div>
                    </div>
                     <div className="text-center text-xs text-muted-foreground">
                        Version {process.env.NEXT_PUBLIC_APP_VERSION} Prototype
                    </div>
                </SidebarFooter>
            </Sidebar>
            <SidebarInset>
                <div className="flex h-14 items-center border-b bg-background px-4 md:hidden">
                <SidebarTrigger />
                </div>
                <main className="flex-1">{children}</main>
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
