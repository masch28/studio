

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet';
import type { Corporation, CorporationFormData, ServiceProviderTypeObject, Person, SupplierCertificate } from '@/lib/types';
import { CORPORATION_STATUSES, CERTIFICATE_RELEVANCE } from '@/lib/types';
import { createCorporationAction, updateCorporationAction, getAllServiceProviderTypes, getAllPeople } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { useEffect, useState, useCallback } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { PdfDropzone } from './pdf-dropzone';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';

const corporationFormSchema = z.object({
  name: z.string().min(1, 'Corporation name is required.'),
  vendorNumber: z.string().optional(),
  contactPerson: z.string().optional(),
  internalContactId: z.string().optional(),
  email: z.string().email('Invalid email address.').optional().or(z.literal('')),
  website: z.string().url('Invalid URL.').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().min(1, 'Address is required.'),
  city: z.string().min(1, 'City is required.'),
  zip: z.string().min(1, 'ZIP code is required.'),
  country: z.string().min(1, 'Country is required.'),
  status: z.enum(CORPORATION_STATUSES, { required_error: 'A status is required.' }),
  type: z.string().min(1, 'A type is required.'),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
  isExcludedFromEvaluation: z.boolean().optional(),
  standardInsuranceAmount: z.coerce.number().optional().nullable(),
  certificateRelevance: z.enum(CERTIFICATE_RELEVANCE).optional(),
  accreditationUrl: z.string().optional(),
  certificates: z.array(z.any()).optional(),
}).superRefine((data, ctx) => {
    if (data.type === 'Spedition' && (data.standardInsuranceAmount === null || data.standardInsuranceAmount === undefined || data.standardInsuranceAmount <= 0)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['standardInsuranceAmount'],
            message: 'Standard insurance amount is required for freight forwarders.',
        });
    }
});


type CorporationFormValues = z.infer<typeof corporationFormSchema>;

interface CorporationFormProps {
  corporation?: Corporation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CorporationForm({ corporation, open, onOpenChange, onSuccess }: CorporationFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const isEditMode = !!corporation;
  const [costDisplayValue, setCostDisplayValue] = useState('');
  const [serviceProviderTypes, setServiceProviderTypes] = useState<ServiceProviderTypeObject[]>([]);
  const [people, setPeople] = useState<Person[]>([]);

  const form = useForm<CorporationFormValues>({
    resolver: zodResolver(corporationFormSchema),
    defaultValues: {
      name: '',
      vendorNumber: '',
      contactPerson: '',
      internalContactId: '',
      email: '',
      website: '',
      phone: '',
      address: '',
      city: '',
      zip: '',
      country: 'Deutschland',
      status: 'Active',
      type: 'Kalibrierdienstleister',
      notes: '',
      isExcludedFromEvaluation: false,
      standardInsuranceAmount: undefined,
      certificateRelevance: undefined,
      accreditationUrl: '',
      certificates: [],
    },
  });

  const fetchInitialData = useCallback(async () => {
    const [typesData, peopleData] = await Promise.all([
        getAllServiceProviderTypes(),
        getAllPeople()
    ]);
    typesData.sort((a,b) => a.name.localeCompare(b.name));
    setServiceProviderTypes(typesData);
    peopleData.sort((a, b) => a.name.localeCompare(b.name));
    setPeople(peopleData);
  }, []);
  
  useEffect(() => {
    if (open) {
      fetchInitialData();
      const initialValues = {
        name: corporation?.name ?? '',
        vendorNumber: corporation?.vendorNumber ?? '',
        contactPerson: corporation?.contactPerson ?? '',
        internalContactId: corporation?.internalContactId ?? '',
        email: corporation?.email ?? '',
        website: corporation?.website ?? '',
        phone: corporation?.phone ?? '',
        address: corporation?.address ?? '',
        city: corporation?.city ?? '',
        zip: corporation?.zip ?? '',
        country: corporation?.country ?? 'Deutschland',
        status: corporation?.status ?? 'Active',
        type: corporation?.type ?? 'Kalibrierdienstleister',
        notes: corporation?.notes ?? '',
        isExcludedFromEvaluation: corporation?.isExcludedFromEvaluation ?? false,
        standardInsuranceAmount: corporation?.standardInsuranceAmount ?? undefined,
        certificateRelevance: corporation?.certificateRelevance ?? undefined,
        accreditationUrl: corporation?.accreditationUrl ?? '',
        certificates: corporation?.certificates ?? [],
      };

      form.reset(initialValues);

      if (initialValues.standardInsuranceAmount) {
        setCostDisplayValue(new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(initialValues.standardInsuranceAmount));
      } else {
        setCostDisplayValue('');
      }
    }
  }, [open, corporation, form, language, fetchInitialData]);


  const onSubmit = async (values: CorporationFormValues) => {
    const action = isEditMode ? updateCorporationAction.bind(null, corporation!.id) : createCorporationAction;
    
    const submissionValues: CorporationFormData = {
        ...values,
        internalContactId: values.internalContactId === '--none--' ? undefined : values.internalContactId,
    }

    const result = await action(submissionValues);

    if (result.success) {
      toast({
        title: isEditMode ? i18n.corporationUpdated : i18n.corporationCreated,
        description: i18n.corporationSaved,
      });
      onSuccess?.();
      onOpenChange(false);
    } else {
       toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.genericError,
      });
    }
  };
  
  const serviceProviderType = form.watch('type');

  const parseLocaleNumber = (stringNumber: string) => {
    if (!stringNumber) return NaN;
    const thousandSeparator = (1111.1).toLocaleString(language).substring(1, 2);
    const decimalSeparator = (1.1).toLocaleString(language).substring(1, 2);

    return parseFloat(
      stringNumber
        .replace(new RegExp(`\\${'thousandSeparator'}`, 'g'), '')
        .replace(new RegExp(`\\${'decimalSeparator'}`), '.')
    );
  };

  const handleCostBlur = () => {
    const numericValue = parseLocaleNumber(costDisplayValue);
    if (!isNaN(numericValue)) {
      form.setValue('standardInsuranceAmount', numericValue, { shouldValidate: true });
      setCostDisplayValue(new Intl.NumberFormat(language, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(numericValue));
    } else {
        form.setValue('standardInsuranceAmount', null);
        setCostDisplayValue('');
    }
  };

  const handleCostFocus = () => {
    const numericValue = parseLocaleNumber(costDisplayValue);
     if (!isNaN(numericValue)) {
        setCostDisplayValue(numericValue.toFixed(2).replace('.', language === 'de' ? ',' : '.'));
    }
  }


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl flex flex-col">
        <SheetHeader>
          <SheetTitle>{isEditMode ? i18n.editServiceProviderTitle : i18n.addNewServiceProviderTitle}</SheetTitle>
          <SheetDescription>
            {isEditMode ? i18n.makeChangesToServiceProvider : i18n.fillInServiceProviderDetails}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} id="corporation-form" className="space-y-4">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.corporationName} *</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.corporationNamePlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="vendorNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kreditorennummer</FormLabel>
                      <FormControl>
                        <Input placeholder="z.B. 70012345" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.serviceProviderType} *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Dienstleistertyp auswählen" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {serviceProviderTypes.map(type => (
                            <SelectItem key={type.id} value={type.name}>{type.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactPerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Externer {i18n.contactPerson}</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.contactPersonPlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
                 <FormField
                  control={form.control}
                  name="internalContactId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Interner Ansprechpartner</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || '--none--'}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={i18n.selectPerson} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="--none--">Kein</SelectItem>
                          {people.map(person => (
                            <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.emailAddress}</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder={i18n.emailPlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.website}</FormLabel>
                      <FormControl>
                        <Input placeholder="https://www.example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.phoneNumber}</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.phonePlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.streetAddress} *</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n.streetAddressPlaceholder} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="zip"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.zip} *</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.zipPlaceholder} {...field} />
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
                      <FormLabel>{i18n.city} *</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.cityPlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Land *</FormLabel>
                      <FormControl>
                        <Input placeholder="z.B. Deutschland" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               {serviceProviderType === 'Spedition' && (
                    <FormField
                    control={form.control}
                    name="standardInsuranceAmount"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{i18n.standardInsuranceAmount} *</FormLabel>
                        <FormControl>
                            <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">€</span>
                                <Input
                                    type="text"
                                    placeholder="z.B. 50000,00"
                                    value={costDisplayValue}
                                    onChange={(e) => setCostDisplayValue(e.target.value)}
                                    onBlur={handleCostBlur}
                                    onFocus={handleCostFocus}
                                    className="pl-7"
                                />
                            </div>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                )}
                {serviceProviderType === 'Testservice' && (
                    <FormField
                        control={form.control}
                        name="accreditationUrl"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Akkreditierungsurkunde (PDF)</FormLabel>
                                <FormControl>
                                    <PdfDropzone
                                        onFileChange={field.onChange}
                                        initialFileUrl={field.value}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
                 <Separator />
                <FormField
                    control={form.control}
                    name="certificateRelevance"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Zertifikatrelevanz</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Relevanz auswählen" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="High">Hoch</SelectItem>
                                    <SelectItem value="Medium">Mittel</SelectItem>
                                    <SelectItem value="Low">Niedrig</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormDescription>Wie wichtig sind die Zertifikate dieses Lieferanten?</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="isExcludedFromEvaluation"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                            <FormLabel>Von der Lieferantenbewertung ausschließen</FormLabel>
                            <FormDescription>
                                Wenn aktiviert, wird dieser Dienstleister nicht in der Lieferantenbewertung angezeigt.
                            </FormDescription>
                        </div>
                        <FormControl>
                            <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            />
                        </FormControl>
                        </FormItem>
                    )}
                />

              <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.status} *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CORPORATION_STATUSES.map(status => (
                            <SelectItem key={status} value={status}>{i18n[status.toLowerCase() as keyof typeof i18n]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.notes}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={i18n.notesPlaceholder} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </div>
        <SheetFooter className="mt-auto">
          <SheetClose asChild>
            <Button type="button" variant="outline">
              {i18n.cancel}
            </Button>
          </SheetClose>
          <Button type="submit" form="corporation-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? i18n.saveChanges : i18n.create}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
