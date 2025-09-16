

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

function GaugeWiseIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-primary"
    >
      <path
        d="M12 3C13.0982 5.38972 15.6103 7 18.5 7C20.2849 7 21.8315 6.36817 23 5.38972"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 3C10.9018 5.38972 8.38972 7 5.5 7C3.71507 7 2.16853 6.36817 1 5.38972"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 21V9.5C12 8.39543 12.8954 7.5 14 7.5C15.1046 7.5 16 8.39543 16 9.5V11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 21V9.5C12 8.39543 11.1046 7.5 10 7.5C8.89543 7.5 8 9.5V11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
                    <GaugeWiseIcon />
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
                            <Link href="/dashboard/calibration-instructions">
                                <ClipboardCheck />
                                <span>{i18n.calibrationinstructions}</span>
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
