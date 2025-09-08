

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ShieldCheck, History } from 'lucide-react';
import { getAllLogs } from '@/lib/logging';
import { ActivityLogTable } from '@/components/activity-log-table';

function PermissionRow({ label, description, checked, onCheckedChange }: { label: string, description: string, checked?: boolean, onCheckedChange?: (checked: boolean) => void }) {
    return (
        <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
                <Label htmlFor={`perm-${label}`} className="text-base">{label}</Label>
                <p className="text-sm text-muted-foreground">
                    {description}
                </p>
            </div>
            <Switch id={`perm-${label}`} checked={checked} onCheckedChange={onCheckedChange} />
        </div>
    )
}


export default async function SettingsPage() {
    const logs = await getAllLogs();
    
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
                                        <PermissionRow label="Full Access" description="Admins have unrestricted access to all features." checked={true} />
                                    </div>
                                </div>
                                <div className='space-y-4'>
                                    <div className='flex items-center gap-2'>
                                        <ShieldCheck className='h-5 w-5 text-muted-foreground' />
                                        <h3 className='text-lg font-semibold'>User</h3>
                                    </div>
                                     <div className='pl-7 space-y-4'>
                                        <PermissionRow label="View Gauges" description="Can view all gauge details and calibration history." checked={true} />
                                        <PermissionRow label="Add Calibration Records" description="Can add new calibration records for existing gauges." checked={true} />
                                        <PermissionRow label="Create & Edit Gauges" description="Can create new gauges and edit existing ones." />
                                        <PermissionRow label="Delete Gauges" description="Can delete gauges and all their associated data." />
                                        <PermissionRow label="Manage People" description="Can add, edit, and remove people and contacts." />
                                        <PermissionRow label="Manage Corporations" description="Can add, edit, and remove external calibration corporations." />
                                        <PermissionRow label="Access Settings" description="Can view and modify application settings and user access." />
                                    </div>
                                </div>

                            </CardContent>
                             <CardFooter>
                                <Button>Save Permission Changes</Button>
                            </CardFooter>
                        </Card>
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
                         <Card>
                            <CardHeader>
                                <CardTitle>Application Settings</CardTitle>
                                <CardDescription>Manage general application preferences.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                 <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Data Management</Label>
                                        <p className="text-sm text-muted-foreground">
                                           This will reset the application to its initial state.
                                        </p>
                                    </div>
                                    <Button variant="destructive">Reset Application Data</Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}
