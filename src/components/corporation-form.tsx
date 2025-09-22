

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogBody,
} from '@/components/ui/dialog';
import type { Corporation, CorporationFormData } from '@/lib/types';
import { CORPORATION_STATUSES, SERVICE_PROVIDER_TYPES } from '@/lib/types';
import { createCorporationAction, updateCorporationAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import { useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

const corporationFormSchema = z.object({
  name: z.string().min(1, 'Corporation name is required.'),
  contactPerson: z.string().optional(),
  email: z.string().email('Invalid email address.').optional().or(z.literal('')),
  website: z.string().url('Invalid URL.').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().min(1, 'Address is required.'),
  city: z.string().min(1, 'City is required.'),
  zip: z.string().min(1, 'ZIP code is required.'),
  status: z.enum(CORPORATION_STATUSES, { required_error: 'A status is required.' }),
  type: z.enum(SERVICE_PROVIDER_TYPES, { required_error: 'A type is required.' }),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters.").optional(),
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
  const { i18n } = useI18n();
  const isEditMode = !!corporation;

  const form = useForm<CorporationFormValues>({
    resolver: zodResolver(corporationFormSchema),
    defaultValues: {
      name: '',
      contactPerson: '',
      email: '',
      website: '',
      phone: '',
      address: '',
      city: '',
      zip: '',
      status: 'Active',
      type: 'Kalibrierdienstleister',
      notes: '',
    },
  });
  
  useEffect(() => {
    if (open) {
      form.reset({
        name: corporation?.name ?? '',
        contactPerson: corporation?.contactPerson ?? '',
        email: corporation?.email ?? '',
        website: corporation?.website ?? '',
        phone: corporation?.phone ?? '',
        address: corporation?.address ?? '',
        city: corporation?.city ?? '',
        zip: corporation?.zip ?? '',
        status: corporation?.status ?? 'Active',
        type: corporation?.type ?? 'Kalibrierdienstleister',
        notes: corporation?.notes ?? '',
      });
    }
  }, [open, corporation, form]);


  const onSubmit = async (values: CorporationFormValues) => {
    const action = isEditMode ? updateCorporationAction.bind(null, corporation!.id) : createCorporationAction;
    const result = await action(values);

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? i18n.editServiceProviderTitle : i18n.addNewServiceProviderTitle}</DialogTitle>
          <DialogDescription>
            {isEditMode ? i18n.makeChangesToServiceProvider : i18n.fillInServiceProviderDetails}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                          {SERVICE_PROVIDER_TYPES.map(type => (
                            <SelectItem key={type} value={type}>{i18n[type.toLowerCase() as keyof typeof i18n] || type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="contactPerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n.contactPerson}</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.contactPersonPlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
              </div>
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
                    <FormItem className="md:col-span-2">
                      <FormLabel>{i18n.city} *</FormLabel>
                      <FormControl>
                        <Input placeholder={i18n.cityPlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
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

              <DialogFooter className="pt-4">
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {i18n.cancel}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEditMode ? i18n.saveChanges : i18n.create}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
