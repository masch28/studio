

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
import type { LogEntry, RolePermissions, Permission } from '@/lib/types';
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

    const handleReset = async () => {
        setIsResetting(true);
        const result = await resetAllDataAction();
        if (result.success) {
            toast({
                title: 'Application Reset',
                description: 'All data has been successfully reset to its initial state.',
            });
        } else {
             toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message || 'Failed to reset application data.',
            });
        }
        setIsResetting(false);
        setIsResetDialogOpen(false);
    }
    
    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Application Settings</CardTitle>
                    <CardDescription>Manage general application preferences.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Data Management</Label>
                            <p className="text-sm text-muted-foreground">
                               This will permanently delete all current data and reset the application to its initial state.
                            </p>
                        </div>
                        <Button variant="destructive" onClick={() => setIsResetDialogOpen(true)}>Reset Application Data</Button>
                    </div>
                </CardContent>
            </Card>
            <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
                 <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete all gauges, people, corporations, and logs, and reset the application to its original demonstration state.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isResetting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleReset} disabled={isResetting} className="bg-destructive hover:bg-destructive/90">
                           {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                           Yes, Reset Data
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

const PERMISSION_METADATA: { [key in Permission]: { label: string; description: string } } = {
    canCreateEditGauges: { label: 'Create & Edit Gauges', description: 'Can create new gauges and edit existing ones.' },
    canDeleteGauges: { label: 'Delete Gauges', description: 'Can delete gauges and all their associated data.' },
    canBlockGauges: { label: 'Block & Unblock Gauges', description: 'Can take gauges out of service and return them.' },
    canAddCalibrationRecords: { label: 'Add Calibration Records', description: 'Can add new calibration records for existing gauges.' },
    canManagePeople: { label: 'Manage People', description: 'Can add, edit, and remove people and contacts.' },
    canManageCorporations: { label: 'Manage Corporations', description: 'Can add, edit, and remove external calibration corporations.' },
    canAccessSettings: { label: 'Access Settings', description: 'Can view and modify application settings and user access.' },
};

function UserAccessSettings() {
    const [permissions, setPermissions] = useState<RolePermissions>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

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
                    title: 'Permissions Updated',
                    description: `Successfully updated permissions for the User role.`,
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.message || 'Failed to update permissions.',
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
            <CardTitle>User Access Control</CardTitle>
            <CardDescription>Define what different roles can see and do within the application.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className='space-y-4'>
                <div className='flex items-center gap-2'>
                    <ShieldCheck className='h-5 w-5 text-primary' />
                    <h3 className='text-lg font-semibold'>Admin</h3>
                </div>
                <div className='pl-7 space-y-4'>
                    <PermissionRow label="Full Access" description="Admins have unrestricted access to all features." checked={true} disabled />
                </div>
            </div>
            <div className='space-y-4'>
                <div className='flex items-center gap-2'>
                    <ShieldCheck className='h-5 w-5 text-muted-foreground' />
                    <h3 className='text-lg font-semibold'>User</h3>
                </div>
                    <div className='pl-7 space-y-4'>
                        {Object.entries(PERMISSION_METADATA).map(([key, { label, description }]) => (
                             <PermissionRow 
                                key={key}
                                label={label} 
                                description={description} 
                                checked={permissions.User?.includes(key as Permission)}
                                onCheckedChange={(checked) => handlePermissionChange(key as Permission, checked)}
                                disabled={isPending}
                             />
                        ))}
                    </div>
            </div>

        </CardContent>
    </Card>
    );
}

export default function SettingsPage() {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    
    useEffect(() => {
        getAllLogs().then(setLogs);
    }, []);
    
    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <h1 className="text-xl font-semibold">Settings</h1>
            </header>
            <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
                <Tabs defaultValue="profile" className="w-full">
                    <TabsList className="grid w-full grid-cols-5 max-w-2xl">
                        <TabsTrigger value="profile">Profile</TabsTrigger>
                        <TabsTrigger value="notifications">Notifications</TabsTrigger>
                        <TabsTrigger value="user-access">User Access</TabsTrigger>
                        <TabsTrigger value="activity-log">Activity Log</TabsTrigger>
                        <TabsTrigger value="application">Application</TabsTrigger>
                    </TabsList>
                    <TabsContent value="profile" className='max-w-md'>
                        <Card>
                            <CardHeader>
                                <CardTitle>Profile Settings</CardTitle>
                                <CardDescription>Update your personal information.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Name</Label>
                                    <Input id="name" defaultValue="John Doe" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input id="email" type="email" defaultValue="john.doe@example.com" />
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button>Save Changes</Button>
                            </CardFooter>
                        </Card>
                    </TabsContent>
                    <TabsContent value="notifications" className='max-w-md'>
                        <Card>
                            <CardHeader>
                                <CardTitle>Notification Settings</CardTitle>
                                <CardDescription>Configure how you receive alerts.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="due-soon-days">"Due Soon" Threshold (Days)</Label>
                                    <Input id="due-soon-days" type="number" defaultValue="30" />
                                    <p className="text-sm text-muted-foreground">
                                        Gauges will be marked as "Due Soon" this many days before their calibration date.
                                    </p>
                                </div>
                                 <div className="flex items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="email-reminders" className="text-base">Email Reminders</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Receive email notifications for gauges that are due soon or overdue.
                                        </p>
                                    </div>
                                    <Switch id="email-reminders" defaultChecked />
                                </div>
                            </CardContent>
                             <CardFooter>
                                <Button>Save Changes</Button>
                             </CardFooter>
                        </Card>
                    </TabsContent>
                    <TabsContent value="user-access" className='max-w-2xl'>
                         <UserAccessSettings />
                    </TabsContent>
                    <TabsContent value="activity-log" className='max-w-4xl'>
                         <Card>
                            <CardHeader>
                                <CardTitle>Activity Log</CardTitle>
                                <CardDescription>A chronological record of all actions performed in the system.</CardDescription>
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
