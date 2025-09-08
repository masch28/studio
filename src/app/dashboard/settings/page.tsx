import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';

export default function SettingsPage() {
    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <h1 className="text-xl font-semibold">Settings</h1>
            </header>
            <main className="flex-1 space-y-6 p-4 sm:p-6">
                <Tabs defaultValue="profile" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 max-w-md">
                        <TabsTrigger value="profile">Profile</TabsTrigger>
                        <TabsTrigger value="notifications">Notifications</TabsTrigger>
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
