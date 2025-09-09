
'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ShieldCheck, History, Loader2 } from 'lucide-react';
import { getAllLogs } from '@/lib/logging';
import { ActivityLogTable } from '@/components/activity-log-table';
import type { LogEntry, RolePermissions, Permission, UserRole } from '@/lib/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { resetAllDataAction, updateRolePermissionsAction } from '@/lib/actions';
import { getRolePermissions } from '@/lib/data';
import { useI18n } from '@/hooks/use-i18n';
import { PERMISSIONS } from '@/lib/types';


interface PermissionRowProps {
  label: string;
  description: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}


function PermissionRow({ label, description, checked, onCheckedChange, disabled = false }: PermissionRowProps) {
    return (
        <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
                <Label htmlFor={`perm-${label}`} className="text-base">{label}</Label>
                <p className="text-sm text-muted-foreground">
                    {description}
                </p>
            </div>
            <Switch id={`perm-${label}`} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
        </div>
    )
}

function ApplicationSettings() {
    const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const { toast } = useToast();
    const { i18n } = useI18n();

    const handleReset = async () => {
        setIsResetting(true);
        const result = await resetAllDataAction();
        if (result.success) {
            toast({
                title: i18n.applicationReset,
                description: i18n.applicationResetDescription,
            });
        } else {
             toast({
                variant: 'destructive',
                title: i18n.error,
                description: result.message || i18n.resetError,
            });
        }
        setIsResetting(false);
        setIsResetDialogOpen(false);
    }
    
    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>{i18n.applicationSettings}</CardTitle>
                    <CardDescription>{i18n.manageGeneralPreferences}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label className="text-base font-semibold">{i18n.dataManagement}</Label>
                            <p className="text-sm text-muted-foreground">
                               {i18n.resetDataDescription}
                            </p>
                        </div>
                        <Button variant="destructive" onClick={() => setIsResetDialogOpen(true)}>{i18n.resetApplicationData}</Button>
                    </div>
                </CardContent>
            </Card>
            <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
                 <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{i18n.resetDialogTitle}</AlertDialogTitle>
                        <AlertDialogDescription>
                        {i18n.resetDialogDescription}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isResetting}>{i18n.cancel}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleReset} disabled={isResetting} className="bg-destructive hover:bg-destructive/90">
                           {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                           {i18n.yesResetData}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

function UserAccessSettings() {
    const { i18n } = useI18n();
    const [permissions, setPermissions] = useState<RolePermissions>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    const PERMISSION_METADATA: { [key in Permission]: { label: string; description: string } } = {
        canCreateEditGauges: { label: i18n.canCreateEditGauges, description: i18n.canCreateEditGaugesDescription },
        canDeleteGauges: { label: i18n.canDeleteGauges, description: i18n.canDeleteGaugesDescription },
        canBlockGauges: { label: i18n.canBlockGauges, description: i18n.canBlockGaugesDescription },
        canAddCalibrationRecords: { label: i18n.canAddCalibrationRecords, description: i18n.canAddCalibrationRecordsDescription },
        canManagePeople: { label: i18n.canManagePeople, description: i18n.canManagePeopleDescription },
        canManageServiceProviders: { label: i18n.canManageServiceProviders, description: i18n.canManageServiceProvidersDescription },
        canAccessSettings: { label: i18n.canAccessSettings, description: i18n.canAccessSettingsDescription },
        canManageContracts: { label: i18n.canManageContracts, description: i18n.canManageContracts },
    };

    useEffect(() => {
        getRolePermissions().then(data => {
            setPermissions(data);
            setIsLoading(false);
        });
    }, []);

    const handlePermissionChange = (permission: Permission, enabled: boolean) => {
        const currentUserPermissions = permissions['User'] ?? [];
        let newUserPermissions: Permission[];

        if (enabled) {
            newUserPermissions = [...currentUserPermissions, permission];
        } else {
            newUserPermissions = currentUserPermissions.filter(p => p !== permission);
        }
        
        const updatedPermissions = { ...permissions, 'User': newUserPermissions };
        setPermissions(updatedPermissions);

        startTransition(async () => {
            const result = await updateRolePermissionsAction('User', newUserPermissions);
             if (result.success) {
                toast({
                    title: i18n.permissionsUpdated,
                    description: i18n.permissionsUpdatedMessage,
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: i18n.error,
                    description: result.message || i18n.updatePermissionError,
                });
                // Revert optimistic update on failure
                getRolePermissions().then(setPermissions);
            }
        });
    };

    if (isLoading) {
        return (
             <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <Card>
        <CardHeader>
            <CardTitle>{i18n.userAccessControl}</CardTitle>
            <CardDescription>{i18n.defineRoles}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className='space-y-4'>
                <div className='flex items-center gap-2'>
                    <ShieldCheck className='h-5 w-5 text-primary' />
                    <h3 className='text-lg font-semibold'>{i18n.admin}</h3>
                </div>
                <div className='pl-7 space-y-4'>
                    <PermissionRow label={i18n.fullAccess} description={i18n.fullAccessDescription} checked={true} disabled />
                </div>
            </div>
            <div className='space-y-4'>
                <div className='flex items-center gap-2'>
                    <ShieldCheck className='h-5 w-5 text-muted-foreground' />
                    <h3 className='text-lg font-semibold'>{i18n.user}</h3>
                </div>
                    <div className='pl-7 space-y-4'>
                        {PERMISSIONS.map((key) => {
                            const metadata = PERMISSION_METADATA[key];
                            if (!metadata) return null;
                            return (
                                <PermissionRow 
                                    key={key}
                                    label={metadata.label} 
                                    description={metadata.description} 
                                    checked={permissions.User?.includes(key as Permission)}
                                    onCheckedChange={(checked) => handlePermissionChange(key as Permission, checked)}
                                    disabled={isPending}
                                />
                            )
                        })}
                    </div>
            </div>

        </CardContent>
    </Card>
    );
}

export default function SettingsPage() {
    const { i18n } = useI18n();
    const [logs, setLogs] = useState<LogEntry[]>([]);
    
    useEffect(() => {
        getAllLogs().then(setLogs);
    }, []);
    
    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <h1 className="text-xl font-semibold">{i18n.settings}</h1>
            </header>
            <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
                <Tabs defaultValue="profile" className="w-full">
                    <TabsList className="grid w-full grid-cols-5 max-w-2xl">
                        <TabsTrigger value="profile">{i18n.profile}</TabsTrigger>
                        <TabsTrigger value="notifications">{i18n.notifications}</TabsTrigger>
                        <TabsTrigger value="user-access">{i18n.userAccess}</TabsTrigger>
                        <TabsTrigger value="activity-log">{i18n.activityLog}</TabsTrigger>
                        <TabsTrigger value="application">{i18n.application}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="profile" className='max-w-md'>
                        <Card>
                            <CardHeader>
                                <CardTitle>{i18n.profileSettings}</CardTitle>
                                <CardDescription>{i18n.updateYourInfo}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">{i18n.name}</Label>
                                    <Input id="name" defaultValue="John Doe" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">{i18n.email}</Label>
                                    <Input id="email" type="email" defaultValue="john.doe@example.com" />
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button>{i18n.saveChanges}</Button>
                            </CardFooter>
                        </Card>
                    </TabsContent>
                    <TabsContent value="notifications" className='max-w-md'>
                        <Card>
                            <CardHeader>
                                <CardTitle>{i18n.notificationSettings}</CardTitle>
                                <CardDescription>{i18n.configureAlerts}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="due-soon-days">{i18n.dueSoonThreshold}</Label>
                                    <Input id="due-soon-days" type="number" defaultValue="30" />
                                    <p className="text-sm text-muted-foreground">
                                        {i18n.dueSoonThresholdDescription}
                                    </p>
                                </div>
                                 <div className="flex items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="email-reminders" className="text-base">{i18n.emailReminders}</Label>
                                        <p className="text-sm text-muted-foreground">
                                            {i18n.emailRemindersDescription}
                                        </p>
                                    </div>
                                    <Switch id="email-reminders" defaultChecked />
                                </div>
                            </CardContent>
                             <CardFooter>
                                <Button>{i18n.saveChanges}</Button>
                             </CardFooter>
                        </Card>
                    </TabsContent>
                    <TabsContent value="user-access" className='max-w-2xl'>
                         <UserAccessSettings />
                    </TabsContent>
                    <TabsContent value="activity-log" className='max-w-4xl'>
                         <Card>
                            <CardHeader>
                                <CardTitle>{i18n.activityLogTitle}</CardTitle>
                                <CardDescription>{i18n.activityLogDescription}</CardDescription>
                            </CardHeader>
                            <CardContent>
                               <ActivityLogTable logs={logs} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="application" className='max-w-md'>
                         <ApplicationSettings />
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
