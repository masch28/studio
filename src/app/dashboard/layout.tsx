

'use client';

import * as React from 'react';
import Image from 'next/image';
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
                d="M17.284 10.958a6.53 6.53 0 00-5.326-5.326.87.87 0 00-.817.817 6.53 6.53 0 005.326 5.326.87.87 0 00.817-.817zM23.95 21.05l-3.308-3.308a9.408 9.408 0 002.3-5.918c0-5.2-4.218-9.42-9.42-9.42-5.2 0-9.419 4.22-9.419 9.42s4.219 9.42 9.42 9.42a9.41 9.41 0 005.917-2.3l3.308 3.309a.87.87 0 101.23-1.231zM26.25 10.5h-1.75a.875.875 0 000 1.75h1.75a.875.875 0 000-1.75zm-1.897-4.053l1.237-1.237a.875.875 0 10-1.237-1.237l-1.237 1.237a.875.875 0 101.237 1.237zm-19.2-.001l-1.237-1.237a.875.875 0 10-1.237 1.237l1.237 1.237a.875.875 0 001.237-1.237zm-1.897 4.054H1.75a.875.875 0 000 1.75h1.75a.875.875 0 000-1.75zM14 3.5V1.75a.875.875 0 00-1.75 0V3.5a.875.875 0 001.75 0z"
                fill="currentColor"
            ></path>
            <path
                d="M13.125 15.341a.875.875 0 00-1.238 0l-2.187 2.187-1.01-1.01a.875.875 0 10-1.237 1.238l1.628 1.628a.875.875 0 001.237 0l2.813-2.813a.875.875 0 000-1.23z"
                fill="currentColor"
            ></path>
        </svg>
    )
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
                <div className="flex items-center gap-3">
                    <QontrolXLogo />
                    <span className="font-headline text-lg font-semibold tracking-tight">QontrolX</span>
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
