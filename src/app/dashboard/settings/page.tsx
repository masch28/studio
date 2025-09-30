

'use client';

import { useState, useEffect, useTransition, useRef, useCallback, Suspense } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ShieldCheck, History, Loader2, Building, Type, SlidersHorizontal, Users, FileText, Wrench, Settings, Download, Upload, KeyRound, AlertTriangle, Trash2, ShieldAlert, Database } from 'lucide-react';
import { downloadBackupFileAction, importBackupFileAction } from '@/lib/actions';
import { ActivityLogTable } from '@/components/activity-log-table';
import type { LogEntry, RolePermissions, Permission, UserRole, CompanyInfo, Person, License, LicenseTier } from '@/lib/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { resetAllDataAction, updateRolePermissionsAction, updateCompanyInfoAction, getRolePermissions, getCompanyInfo, getPersonById, getAllPeople, getLicense, updateLicenseKeyAction, resetLicenseKeyAction } from '@/lib/actions';
import { useI18n } from '@/hooks/use-i18n';
import { PERMISSIONS } from '@/lib/types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ImageDropzone } from '@/components/image-dropzone';
import { GaugeTypesSettings } from '@/components/gauge-types-settings';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Textarea } from '@/components/ui/textarea';
import { PeopleTable } from '@/components/people-table';
import { AddPersonButton } from '@/components/add-person-button';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useSearchParams } from 'next/navigation';
import { format, addYears } from 'date-fns';
import { MaterialsSettings } from '@/components/materials-settings';


function PermissionRow({ label, description, checked, onCheckedChange, disabled }: { label: string, description: string, checked?: boolean, onCheckedChange?: (checked: boolean) => void, disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="space-y-0.5">
        <Label className="text-sm font-medium">{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </div>
  );
}

const profileFormSchema = z.object({
    name: z.string().min(1, 'Name is required.'),
    email: z.string().email('Invalid email address.'),
});
type ProfileFormValues = z.infer<typeof profileFormSchema>;

const companyInfoFormSchema = z.object({
    name: z.string().min(1, 'Company name is required.'),
    address: z.string().min(1, 'Address is required.'),
    city: z.string().min(1, 'City and ZIP code is required.'),
    logoUrl: z.string().optional(),
    defaultGaugeImageUrl: z.string().optional(),
    printFooterArea1: z.string().optional(),
    printFooterArea2: z.string().optional(),
    printFooterArea3: z.string().optional(),
    printFooterArea4: z.string().optional(),
});
type CompanyInfoFormValues = z.infer<typeof companyInfoFormSchema>;

const licenseFormSchema = z.object({
  key: z.string().min(1, 'License key is required.'),
});
type LicenseFormValues = z.infer<typeof licenseFormSchema>;


function ProfileSettings() {
    const { i18n } = useI18n();
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    const { permissions, role } = usePermissions();
    const [user, setUser] = useState<Person | null>(null);

    const form = useForm<ProfileFormValues>({
        resolver: zodResolver(profileFormSchema),
        defaultValues: { name: '', email: '' },
    });

    useEffect(() => {
       async function fetchUser() {
            const userData = await getPersonById('person-1'); // Mock current user
            if(userData) {
                setUser(userData);
                form.reset({ name: userData.name, email: userData.email });
            }
       }
       fetchUser();
    }, [form]);

    const onSubmit = (values: ProfileFormValues) => {
        startTransition(async () => {
            // In a real app, you'd call an action like `updateUserProfileAction(values)`
            // For now, we just simulate a successful save.
            await new Promise(resolve => setTimeout(resolve, 500));
            toast({
                title: i18n.profileUpdated,
                description: i18n.profileUpdatedMessage,
            });
        });
    };

    return (
        <Card>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <CardHeader>
                        <CardTitle>{i18n.profileSettings}</CardTitle>
                        <CardDescription>{i18n.updateYourInfo}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.name}</FormLabel>
                                <FormControl>
                                    <Input placeholder={i18n.personNamePlaceholder} {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>{i18n.email}</FormLabel>
                                <FormControl>
                                    <Input type="email" placeholder={i18n.personEmailPlaceholder} {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </CardContent>
                    <CardFooter>
                         <Button type="submit" disabled={isPending}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {i18n.saveChanges}
                        </Button>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    );
}

function CompanySettings() {
    const { i18n } = useI18n();
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();

    const form = useForm<CompanyInfoFormValues>({
        resolver: zodResolver(companyInfoFormSchema),
        defaultValues: {
            name: '',
            address: '',
            city: '',
            logoUrl: '',
            defaultGaugeImageUrl: '',
            printFooterArea1: '',
            printFooterArea2: '',
            printFooterArea3: '',
            printFooterArea4: '',
        },
    });

    useEffect(() => {
        async function fetchData() {
            const info = await getCompanyInfo();
            if (info) {
                form.reset(info);
            }
        }
        fetchData();
    }, [form]);

    const onSubmit = (values: CompanyInfoFormValues) => {
        startTransition(async () => {
            const result = await updateCompanyInfoAction(values);
            if (result.success) {
                toast({
                    title: i18n.companyInfoUpdated,
                    description: i18n.companyInfoUpdatedMessage,
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.message || 'Failed to update company info.',
                });
            }
        });
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{i18n.companyInformation}</CardTitle>
                <CardDescription>{i18n.manageCompanyInfo}</CardDescription>
            </CardHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <CardContent className="space-y-6">
                        <Tabs defaultValue="account">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="account">Company Account</TabsTrigger>
                                <TabsTrigger value="info">Company Information</TabsTrigger>
                            </TabsList>
                            <TabsContent value="account" className="mt-6 space-y-6">
                                <FormField
                                    control={form.control}
                                    name="logoUrl"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.companyLogo}</FormLabel>
                                        <FormControl>
                                            <ImageDropzone 
                                                currentImageUrl={field.value}
                                                onImageChange={field.onChange}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{i18n.corporationName}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={i18n.corporationNamePlaceholder} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                     <FormField
                                        control={form.control}
                                        name="address"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>{i18n.streetAndNumber}</FormLabel>
                                            <FormControl>
                                                <Input placeholder={i18n.streetAddressPlaceholder} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                     <FormField
                                        control={form.control}
                                        name="city"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>{i18n.cityAndZip}</FormLabel>
                                            <FormControl>
                                                <Input placeholder={i18n.cityPlaceholder} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </TabsContent>
                             <TabsContent value="info" className="mt-6 space-y-6">
                                <FormField
                                    control={form.control}
                                    name="defaultGaugeImageUrl"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Standard-Prüfmittelbild</FormLabel>
                                        <FormControl>
                                            <ImageDropzone 
                                                currentImageUrl={field.value}
                                                onImageChange={field.onChange}
                                            />
                                        </FormControl>
                                        <FormDescription>
                                            Dieses Bild wird für alle Prüfmittel verwendet, für die kein eigenes Bild hochgeladen wurde.
                                        </FormDescription>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Separator />
                                <div>
                                    <Label>Print Layout Footer</Label>
                                    <p className="text-sm text-muted-foreground mb-4">Diese Informationen werden in der Fußzeile von Ausdrucken wie Lieferscheinen angezeigt.</p>
                                    <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                            control={form.control}
                                            name="printFooterArea1"
                                            render={({ field }) => (
                                                <FormItem>
                                                <FormLabel>Bereich 1</FormLabel>
                                                <FormControl>
                                                    <Textarea className="resize-none" rows={4} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    <FormField
                                            control={form.control}
                                            name="printFooterArea2"
                                            render={({ field }) => (
                                                <FormItem>
                                                <FormLabel>Bereich 2</FormLabel>
                                                <FormControl>
                                                    <Textarea className="resize-none" rows={4} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    <FormField
                                            control={form.control}
                                            name="printFooterArea3"
                                            render={({ field }) => (
                                                <FormItem>
                                                <FormLabel>Bereich 3</FormLabel>
                                                <FormControl>
                                                    <Textarea className="resize-none" rows={4} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    <FormField
                                            control={form.control}
                                            name="printFooterArea4"
                                            render={({ field }) => (
                                                <FormItem>
                                                <FormLabel>Bereich 4</FormLabel>
                                                <FormControl>
                                                    <Textarea className="resize-none" rows={4} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </TabsContent>
                        </Tabs>

                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {i18n.saveCompanyInfo}
                        </Button>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    );
}

function LicenseSettings() {
  const { i18n } = useI18n();
  const { toast } = useToast();
  const { triggerRefresh } = useRefresh();
  const [isPending, startTransition] = useTransition();
  const [license, setLicense] = useState<License | null>(null);

  const form = useForm<LicenseFormValues>({
    resolver: zodResolver(licenseFormSchema),
    defaultValues: { key: '' },
  });

  const fetchLicense = useCallback(async () => {
      const data = await getLicense();
      setLicense(data);
      if (data.tier !== 'Inactive' && data.tier !== 'Expired') {
          form.reset({ key: data.key });
      } else {
          form.reset({ key: '' });
      }
  }, [form]);

  useEffect(() => {
    fetchLicense();
  }, [fetchLicense, triggerRefresh]);

  const onSubmit = (values: LicenseFormValues) => {
    startTransition(async () => {
      const result = await updateLicenseKeyAction(values.key);
      if (result.success) {
        toast({ title: 'Lizenzschlüssel aktualisiert', description: 'Ihr Lizenzschlüssel wurde erfolgreich gespeichert.' });
        fetchLicense();
        triggerRefresh();
      } else {
        toast({ variant: 'destructive', title: 'Fehler', description: result.message });
      }
    });
  };

  const handleReset = () => {
    startTransition(async () => {
        const result = await resetLicenseKeyAction();
        if (result.success) {
            toast({ title: 'Lizenzschlüssel zurückgesetzt', description: 'Ihr Lizenzschlüssel wurde entfernt.' });
            fetchLicense();
            triggerRefresh();
        } else {
            toast({ variant: 'destructive', title: 'Fehler', description: result.message });
        }
    });
  }
  
  const tier = license?.tier || 'Inactive';
  const isLicenseActive = tier !== 'Inactive' && tier !== 'Expired';
  const displayKey = isLicenseActive ? form.getValues('key') : '';
  const maskedKey = displayKey ? `${displayKey.slice(0, -4)}XXXX` : '';
  
  let tierLabel = tier;
  let tierDescription = `Ihre Lizenz ist aktiv.`;
  if (tier === 'Expired') {
      tierLabel = 'Abgelaufen';
      tierDescription = `Ihre Lizenz ist am ${license?.activatedAt ? format(addYears(new Date(license.activatedAt), 1), 'P') : ''} abgelaufen.`;
  } else if (tier === 'Inactive') {
      tierLabel = 'Inaktiv';
      tierDescription = 'Kein gültiger Lizenzschlüssel gefunden. Bitte geben Sie einen gültigen Schlüssel ein.';
  }

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardHeader>
            <CardTitle>Softwarelizenz</CardTitle>
            <CardDescription>Verwalten Sie Ihren Lizenzschlüssel zur Aktivierung von QontrolX.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <Alert variant={isLicenseActive ? 'default' : 'destructive'} className={cn(isLicenseActive && 'border-green-500 bg-green-50 text-green-900 dark:bg-green-950 dark:border-green-700 dark:text-green-200')}>
               <KeyRound className={cn("h-4 w-4", isLicenseActive ? 'text-green-600' : 'text-destructive')} />
                <AlertTitle>Lizenzstatus: {tierLabel}</AlertTitle>
                <AlertDescription>
                    {tierDescription}
                     {isLicenseActive && license?.activatedAt && ` Läuft ab am: ${format(addYears(new Date(license.activatedAt), 1), 'P')}`}
                </AlertDescription>
            </Alert>
            <FormField
              control={form.control}
              name="key"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lizenzschlüssel</FormLabel>
                   {isLicenseActive ? (
                        <div className="flex h-10 w-full select-none items-center justify-between rounded-md border border-input bg-muted px-3 py-2 text-sm">
                            <span className="font-mono">{maskedKey}</span>
                        </div>
                    ) : (
                        <FormControl>
                            <Input
                            placeholder="Geben Sie Ihren Lizenzschlüssel ein"
                            {...field}
                            disabled={isLicenseActive}
                            />
                        </FormControl>
                    )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button type="submit" disabled={isPending || isLicenseActive}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Lizenzschlüssel speichern
            </Button>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" type="button" disabled={isPending || !isLicenseActive}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Zurücksetzen
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Lizenzschlüssel zurücksetzen?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Sind Sie sicher, dass Sie den aktuellen Lizenzschlüssel entfernen möchten? Die Anwendung wird in den inaktiven Status zurückfallen und die meisten Funktionen werden gesperrt.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                        <AlertDialogAction onClick={handleReset} className="bg-destructive hover:bg-destructive/90">Ja, zurücksetzen</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}


function PeopleSettings() {
    const { i18n } = useI18n();
    const [people, setPeople] = useState<Person[]>([]);
    const [loading, setLoading] = useState(true);
    const { hasPermission } = usePermissions();
    const { refreshKey, triggerRefresh } = useRefresh();

    const fetchData = useCallback(async () => {
        setLoading(true);
        const data = await getAllPeople();
        setPeople(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [refreshKey, fetchData]);

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }
    
    return (
        <Card className="overflow-auto">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>{i18n.peopleAndRoles}</CardTitle>
                        <CardDescription>{i18n.peopleDescription}</CardDescription>
                    </div>
                    {hasPermission('canManagePeople') && (
                        <AddPersonButton onPersonAdd={triggerRefresh} />
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <PeopleTable people={people} />
            </CardContent>
        </Card>
    )
}

function BackupRow({ fileName, onDownload }: { fileName: string, onDownload: () => Promise<void> }) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadClick = async () => {
    setIsDownloading(true);
    await onDownload();
    setIsDownloading(false);
  }

  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{fileName}</p>
      </div>
      <Button variant="outline" size="sm" onClick={handleDownloadClick} disabled={isDownloading}>
        {isDownloading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-2 h-4 w-4" />
        )}
        Herunterladen
      </Button>
    </div>
  );
}

function ImportRow({ fileName, onImport }: { fileName: string, onImport: (file: File) => Promise<void> }) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            setIsConfirmOpen(true);
        }
    };
    
    const handleConfirmImport = async () => {
        if (selectedFile) {
            setIsConfirmOpen(false);
            setIsUploading(true);
            await onImport(selectedFile);
            setIsUploading(false);
            setSelectedFile(null);
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleCancelImport = () => {
        setIsConfirmOpen(false);
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleButtonClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <>
            <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                    <p className="text-sm font-medium">{fileName}</p>
                </div>
                <Input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleFileChange} />
                <Button variant="outline" size="sm" onClick={handleButtonClick} disabled={isUploading}>
                    {isUploading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Upload className="mr-2 h-4 w-4" />
                    )}
                    Importieren
                </Button>
            </div>
            <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Sind Sie sicher?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Dies überschreibt die aktuellen Daten in <strong>{fileName}</strong> mit dem Inhalt der von Ihnen ausgewählten Datei. Diese Aktion kann nicht rückgängig gemacht werden.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={handleCancelImport}>Abbrechen</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmImport}>Ja, importieren</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}


function ApplicationSettings() {
    const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [isDownloadingAll, setIsDownloadingAll] = useState(false);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const { i18n } = useI18n();

    const dataFiles = [
        "gauges.json", "people.json", "corporations.json", "serviceContracts.json",
        "audits.json", "test-plans.json", "gauge-types.json", "company-info.json",
        "gauge-history.json", "service-history.json", "contract-history.json",
    ];
    
    const downloadFile = async (fileName: string) => {
        try {
            const result = await downloadBackupFileAction(fileName);
            if (!result.success || !result.data) {
                throw new Error(result.message || `Failed to get data for ${fileName}`);
            }
            const data = result.data;
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Failed to download file:', error);
            toast({
                variant: 'destructive',
                title: `Could not download ${fileName}`,
                description: 'There was a problem fetching the file from the server.',
            });
        }
    };
    
    const handleDownloadAll = async () => {
        setIsDownloadingAll(true);
        for (const fileName of dataFiles) {
            await downloadFile(fileName);
            await new Promise(resolve => setTimeout(resolve, 300));
        }
        setIsDownloadingAll(false);
        toast({ title: "Download gestartet", description: "Ihr Browser fordert Sie möglicherweise auf, jede Datei zu bestätigen."});
    }

    const handleFileUpload = async (fileName: string, file: File) => {
        const fileContent = await file.text();
        startTransition(async () => {
            const result = await importBackupFileAction(fileName, fileContent);
            if (result.success) {
                toast({ title: "Import erfolgreich", description: `Die Datei ${fileName} wurde erfolgreich importiert.` });
            } else {
                toast({ variant: 'destructive', title: "Import fehlgeschlagen", description: result.message });
            }
        });
    };

    const handleReset = async () => {
        setIsResetting(true);
        toast({
            variant: 'destructive',
            title: "Aktion deaktiviert",
            description: "Das Zurücksetzen von Daten ist in dieser Umgebung nicht verfügbar.",
        });
        setIsResetting(false);
        setIsResetDialogOpen(false);
    }
    
    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Datensicherung & Wiederherstellung</CardTitle>
                    <CardDescription>
                        Laden Sie alle Ihre Anwendungsdaten als JSON-Dateien herunter oder importieren Sie eine Sicherung.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <h4 className="text-md font-semibold mb-2">Daten exportieren</h4>
                        <div className="space-y-2">
                             {dataFiles.map(fileName => 
                                <BackupRow key={`backup-${fileName}`} fileName={fileName} onDownload={() => downloadFile(fileName)} />
                            )}
                        </div>
                         <div className="mt-4">
                             <Button onClick={handleDownloadAll} disabled={isDownloadingAll}>
                                {isDownloadingAll ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Download className="mr-2 h-4 w-4" />
                                )}
                                Alle Daten herunterladen
                            </Button>
                        </div>
                    </div>
                     <Separator />
                     <div>
                        <h4 className="text-md font-semibold mb-2">Daten importieren</h4>
                         <div className="space-y-2">
                            {dataFiles.map(fileName => 
                                <ImportRow key={`import-${fileName}`} fileName={fileName} onImport={(file) => handleFileUpload(fileName, file)} />
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
             <Card className="mt-6 border-destructive/50">
                <CardHeader>
                    <CardTitle className="text-destructive">Gefahrenzone</CardTitle>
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

  const PERMISSION_METADATA: Record<string, { group: string; icon: React.ElementType; permissions: Permission[] }> = {
    'Prüfmittelverwaltung': {
      group: 'Prüfmittelverwaltung',
      icon: SlidersHorizontal,
      permissions: ['canCreateEditGauges', 'canDeleteGauges', 'canBlockGauges', 'canAddCalibrationRecords'],
    },
    'Stammdaten': {
      group: 'Stammdaten',
      icon: Users,
      permissions: ['canManagePeople', 'canManageServiceProviders'],
    },
    'Vertragsverwaltung': {
      group: 'Vertragsverwaltung',
      icon: FileText,
      permissions: ['canManageContracts'],
    },
    'System': {
      group: 'System',
      icon: Settings,
      permissions: ['canAccessSettings'],
    },
  };

  const PERMISSION_DETAILS: Record<Permission, { labelKey: keyof I18n; descriptionKey: keyof I18n }> = {
    canCreateEditGauges: { labelKey: 'canCreateEditGauges', descriptionKey: 'canCreateEditGaugesDescription' },
    canDeleteGauges: { labelKey: 'canDeleteGauges', descriptionKey: 'canDeleteGaugesDescription' },
    canBlockGauges: { labelKey: 'canBlockGauges', descriptionKey: 'canBlockGaugesDescription' },
    canAddCalibrationRecords: { labelKey: 'canAddCalibrationRecords', descriptionKey: 'canAddCalibrationRecordsDescription' },
    canManagePeople: { labelKey: 'canManagePeople', descriptionKey: 'canManagePeopleDescription' },
    canManageServiceProviders: { labelKey: 'canManageServiceProviders', descriptionKey: 'canManageServiceProvidersDescription' },
    canManageContracts: { labelKey: 'canManageContracts', descriptionKey: 'canManageContractsDescription' },
    canAccessSettings: { labelKey: 'canAccessSettings', descriptionKey: 'canAccessSettingsDescription' },
  };

  const fetchPermissions = async () => {
    const data = await getRolePermissions();
    setPermissions(data);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  const handlePermissionChange = (permission: Permission, enabled: boolean) => {
    const currentUserPermissions = permissions['User'] ?? [];
    const newUserPermissions = enabled
      ? [...currentUserPermissions, permission]
      : currentUserPermissions.filter((p) => p !== permission);
    
    const updatedPermissions = { ...permissions, User: newUserPermissions };
    setPermissions(updatedPermissions);

    startTransition(async () => {
      const result = await updateRolePermissionsAction('User', newUserPermissions);
      if (result.success) {
        toast({ title: i18n.permissionsUpdated, description: i18n.permissionsUpdatedMessage });
      } else {
        toast({ variant: 'destructive', title: i18n.error, description: result.message || i18n.updatePermissionError });
        const revertedData = await getRolePermissions();
        setPermissions(revertedData);
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{i18n.userAccessControl}</CardTitle>
        <CardDescription>{i18n.defineRoles}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Admin Role */}
        <div className="space-y-4 rounded-lg border border-primary/20 p-4 bg-primary/5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold text-primary">{i18n.admin}</h3>
          </div>
          <p className="pl-11 text-sm text-primary/80">{i18n.fullAccessDescription}</p>
        </div>

        {/* User Role */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold">{i18n.user}</h3>
          </div>
          <div className="pl-11 space-y-6">
            {Object.values(PERMISSION_METADATA).map(({ group, icon: Icon, permissions: groupPermissions }) => (
              <div key={group} className="space-y-4">
                <h4 className="flex items-center gap-2 text-md font-semibold text-muted-foreground"><Icon className="h-4 w-4" /> {group}</h4>
                <div className="space-y-2">
                  {groupPermissions.map((permission) => (
                    <PermissionRow
                      key={permission}
                      label={i18n[PERMISSION_DETAILS[permission].labelKey]}
                      description={i18n[PERMISSION_DETAILS[permission].descriptionKey]}
                      checked={permissions.User?.includes(permission)}
                      onCheckedChange={(checked) => handlePermissionChange(permission, checked)}
                      disabled={isPending}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SettingsPageContent() {
    const { i18n } = useI18n();
    const { isLicenseActive, licenseTier } = usePermissions();
    const searchParams = useSearchParams();
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const defaultTabFromUrl = searchParams.get('tab');
    const [activeTab, setActiveTab] = useState(defaultTabFromUrl || 'profile');
    const proFeaturesDisabled = licenseTier !== 'Pro';


    useEffect(() => {
        if (!isLicenseActive) {
            setActiveTab('license');
        } else if (defaultTabFromUrl) {
            setActiveTab(defaultTabFromUrl);
        }
    }, [isLicenseActive, defaultTabFromUrl]);

    return (
        <div className="flex h-full flex-col">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
                <div className="flex items-center gap-4">
                    <SidebarTrigger />
                    <h1 className="text-xl font-semibold">{i18n.settings}</h1>
                </div>
            </header>
            <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
                {!isLicenseActive && (
                    <Alert variant="destructive">
                        <ShieldAlert className="h-4 w-4" />
                        <AlertTitle>Keine aktive Lizenz!</AlertTitle>
                        <AlertDescription>
                            Die Anwendung ist gesperrt. Bitte geben Sie einen gültigen Lizenzschlüssel ein, um alle Funktionen zu aktivieren.
                        </AlertDescription>
                    </Alert>
                )}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="max-w-4xl">
                        <TabsTrigger value="profile" disabled={!isLicenseActive}>{i18n.profile}</TabsTrigger>
                        <TabsTrigger value="people" disabled={!isLicenseActive || proFeaturesDisabled}>Benutzer & Kontakte</TabsTrigger>
                        <TabsTrigger value="company" disabled={!isLicenseActive}>Firma</TabsTrigger>
                        <TabsTrigger value="license">Lizenz</TabsTrigger>
                        <TabsTrigger value="master-data" disabled={!isLicenseActive}>Stammdaten</TabsTrigger>
                        <TabsTrigger value="notifications" disabled={!isLicenseActive || proFeaturesDisabled}>{i18n.notifications}</TabsTrigger>
                        <TabsTrigger value="user-access" disabled={!isLicenseActive || proFeaturesDisabled}>{i18n.userAccess}</TabsTrigger>
                        <TabsTrigger value="activity-log" disabled={!isLicenseActive || proFeaturesDisabled}>{i18n.activityLog}</TabsTrigger>
                        <TabsTrigger value="application" disabled={!isLicenseActive || proFeaturesDisabled}>{i18n.application}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="profile" className='max-w-md'>
                        <ProfileSettings />
                    </TabsContent>
                     <TabsContent value="people" className='max-w-4xl'>
                        <PeopleSettings />
                    </TabsContent>
                    <TabsContent value="company" className='max-w-xl'>
                        <CompanySettings />
                    </TabsContent>
                    <TabsContent value="license" className='max-w-md'>
                        <LicenseSettings />
                    </TabsContent>
                    <TabsContent value="master-data" className='max-w-md space-y-6'>
                        <GaugeTypesSettings />
                        <MaterialsSettings />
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
                         <Card className="overflow-auto">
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

export default function SettingsPage() {
    return (
        <Suspense fallback={<div className="flex h-svh w-full items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
            <SettingsPageContent />
        </Suspense>
    )
}
