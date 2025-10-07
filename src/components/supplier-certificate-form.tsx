

'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format, parse } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';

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
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { addSupplierCertificateAction, updateSupplierCertificateAction, getAllCertificateTypes, getAllCertifyingBodies } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { SupplierCertificate, SupplierCertificateFormData, CertificateTypeObject, CertifyingBody } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { PdfDropzone } from './pdf-dropzone';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { AlertTriangle } from 'lucide-react';

const certificateFormSchema = z.object({
  type: z.string().min(1, 'Certificate type is required.'),
  number: z.string().optional(),
  issueDate: z.date({ required_error: 'Issue date is required.' }),
  expiryDate: z.date({ required_error: 'Expiry date is required.' }),
  certifyingBody: z.string().optional(),
  documentUrl: z.string().min(1, 'A document upload is required.'),
});

type CertificateFormValues = z.infer<typeof certificateFormSchema>;

interface SupplierCertificateFormProps {
  corporationId: string;
  certificate?: SupplierCertificate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function SupplierCertificateForm({ corporationId, certificate, open, onOpenChange, onSuccess }: SupplierCertificateFormProps) {
  const { toast } = useToast();
  const { i18n, language } = useI18n();
  const isEditMode = !!certificate;
  const locale = language === 'de' ? de : enUS;
  const dateFormat = language === 'de' ? 'dd.MM.yyyy' : 'MM/dd/yyyy';

  const [certificateTypes, setCertificateTypes] = useState<CertificateTypeObject[]>([]);
  const [certifyingBodies, setCertifyingBodies] = useState<CertifyingBody[]>([]);
  const [issueDatePickerOpen, setIssueDatePickerOpen] = useState(false);
  const [expiryDatePickerOpen, setExpiryDatePickerOpen] = useState(false);
  
  const [selectedIssueDate, setSelectedIssueDate] = useState<Date | undefined>(undefined);
  const [issueDateInputValue, setIssueDateInputValue] = useState('');
  const [selectedExpiryDate, setSelectedExpiryDate] = useState<Date | undefined>(undefined);
  const [expiryDateInputValue, setExpiryDateInputValue] = useState('');


  const form = useForm<CertificateFormValues>({
    resolver: zodResolver(certificateFormSchema),
    defaultValues: {
        type: '',
        number: '',
        issueDate: undefined,
        expiryDate: undefined,
        certifyingBody: '',
        documentUrl: '',
    },
  });
  
  useEffect(() => {
    async function fetchData() {
        const [typesData, bodiesData] = await Promise.all([
            getAllCertificateTypes(),
            getAllCertifyingBodies(),
        ]);
        typesData.sort((a, b) => a.name.localeCompare(b.name));
        setCertificateTypes(typesData);
        bodiesData.sort((a, b) => a.name.localeCompare(b.name));
        setCertifyingBodies(bodiesData);
    }
    if (open) {
      fetchData();
      const initialIssueDate = certificate?.issueDate ? new Date(certificate.issueDate) : undefined;
      const initialExpiryDate = certificate?.expiryDate ? new Date(certificate.expiryDate) : undefined;
      
      form.reset({
        type: certificate?.type ?? '',
        number: certificate?.number ?? '',
        issueDate: initialIssueDate,
        expiryDate: initialExpiryDate,
        certifyingBody: certificate?.certifyingBody ?? '',
        documentUrl: certificate?.documentUrl ?? '',
      });

      setSelectedIssueDate(initialIssueDate);
      setIssueDateInputValue(initialIssueDate ? format(initialIssueDate, dateFormat) : '');
      setSelectedExpiryDate(initialExpiryDate);
      setExpiryDateInputValue(initialExpiryDate ? format(initialExpiryDate, dateFormat) : '');

    }
  }, [open, certificate, form, dateFormat]);

  const onSubmit = async (values: CertificateFormValues) => {
    const action = isEditMode
      ? updateSupplierCertificateAction.bind(null, corporationId, certificate!.id)
      : addSupplierCertificateAction.bind(null, corporationId);

    const submissionValues = {
      ...values,
      certifyingBody: values.certifyingBody === '--none--' ? '' : values.certifyingBody,
    };
    const result = await action(submissionValues);

    if (result.success) {
      toast({
        title: isEditMode ? 'Zertifikat aktualisiert' : 'Zertifikat hinzugefügt',
        description: 'Das Zertifikat wurde erfolgreich gespeichert.',
      });
      onSuccess?.();
    } else {
       toast({
        variant: 'destructive',
        title: i18n.error,
        description: result.message || i18n.genericError,
      });
    }
  };
  
  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: any, setInputState: Function, setPickerDate: Function) => {
      const value = e.target.value.replace(/[^0-9]/g, '');
      let formattedValue = value;
      if (value.length > 2 && value.length <= 4) {
          formattedValue = `${"$"}{value.slice(0,2)}.${"$"}{value.slice(2)}`;
      } else if (value.length > 4) {
          formattedValue = `${"$"}{value.slice(0,2)}.${"$"}{value.slice(2,4)}.${"$"}{value.slice(4,8)}`;
      }
      setInputState(formattedValue.slice(0, 10));

      if (value.length === 8) {
          const parsedDate = parse(value, 'ddMMyyyy', new Date());
          if (!isNaN(parsedDate.getTime())) {
              field.onChange(parsedDate);
              setPickerDate(parsedDate);
              setInputState(format(parsedDate, dateFormat));
          }
      }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Zertifikat bearbeiten' : 'Neues Zertifikat hinzufügen'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Aktualisieren Sie die Details des Zertifikats." : "Wenn Sie ein Zertifikat für einen bereits vorhandenen Typ hochladen, wird die alte Version automatisch archiviert."}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Form {...form}>
            <form id="certificate-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Zertifikatstyp *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Typ auswählen" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {certificateTypes.map(type => (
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
                        name="number"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Zertifikatsnummer</FormLabel>
                            <FormControl>
                                <Input placeholder="z.B. Z-12345" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                     <FormField
                        control={form.control}
                        name="issueDate"
                        render={({ field }) => (
                            <FormItem className="flex flex-col justify-end">
                            <FormLabel>Ausstellungsdatum *</FormLabel>
                            <Popover open={issueDatePickerOpen} onOpenChange={setIssueDatePickerOpen}>
                                <div className="relative">
                                <FormControl>
                                    <Input
                                    value={issueDateInputValue}
                                    onChange={(e) => handleDateInputChange(e, field, setIssueDateInputValue, setSelectedIssueDate)}
                                    onBlur={(e) => {
                                        const parsedDate = parse(e.target.value, dateFormat, new Date());
                                        if (!isNaN(parsedDate.getTime())) {
                                            field.onChange(parsedDate);
                                            setSelectedIssueDate(parsedDate);
                                            setIssueDateInputValue(format(parsedDate, dateFormat));
                                        } else if (!e.target.value) {
                                            field.onChange(undefined);
                                            setSelectedIssueDate(undefined);
                                        }
                                    }}
                                    placeholder={dateFormat}
                                    className="bg-input pr-10"
                                    />
                                </FormControl>
                                <PopoverTrigger asChild>
                                    <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Open calendar">
                                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                </PopoverTrigger>
                                </div>
                                <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={selectedIssueDate} onSelect={setSelectedIssueDate} disabled={(date) => date > new Date()} initialFocus />
                                <div className="flex justify-end gap-2 p-2 border-t">
                                    <Button variant="ghost" size="sm" onClick={() => setIssueDatePickerOpen(false)}>{i18n.cancel}</Button>
                                    <Button size="sm" onClick={() => {
                                        if (selectedIssueDate) {
                                            field.onChange(selectedIssueDate);
                                            setIssueDateInputValue(format(selectedIssueDate, dateFormat));
                                        }
                                        setIssueDatePickerOpen(false);
                                    }}>{i18n.ok}</Button>
                                </div>
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="expiryDate"
                        render={({ field }) => (
                            <FormItem className="flex flex-col justify-end">
                            <FormLabel>Gültigkeitsdatum *</FormLabel>
                            <Popover open={expiryDatePickerOpen} onOpenChange={setExpiryDatePickerOpen}>
                                <div className="relative">
                                <FormControl>
                                    <Input
                                    value={expiryDateInputValue}
                                    onChange={(e) => handleDateInputChange(e, field, setExpiryDateInputValue, setSelectedExpiryDate)}
                                    onBlur={(e) => {
                                        const parsedDate = parse(e.target.value, dateFormat, new Date());
                                        if (!isNaN(parsedDate.getTime())) {
                                            field.onChange(parsedDate);
                                            setSelectedExpiryDate(parsedDate);
                                            setExpiryDateInputValue(format(parsedDate, dateFormat));
                                        } else if (!e.target.value) {
                                            field.onChange(undefined);
                                            setSelectedExpiryDate(undefined);
                                        }
                                    }}
                                    placeholder={dateFormat}
                                    className="bg-input pr-10"
                                    />
                                </FormControl>
                                <PopoverTrigger asChild>
                                    <Button variant="ghost" className="absolute right-0 top-0 h-full px-3" aria-label="Open calendar">
                                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                </PopoverTrigger>
                                </div>
                                <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={selectedExpiryDate} onSelect={setSelectedExpiryDate} initialFocus />
                                <div className="flex justify-end gap-2 p-2 border-t">
                                    <Button variant="ghost" size="sm" onClick={() => setExpiryDatePickerOpen(false)}>{i18n.cancel}</Button>
                                    <Button size="sm" onClick={() => {
                                        if (selectedExpiryDate) {
                                            field.onChange(selectedExpiryDate);
                                            setExpiryDateInputValue(format(selectedExpiryDate, dateFormat));
                                        }
                                        setExpiryDatePickerOpen(false);
                                    }}>{i18n.ok}</Button>
                                </div>
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                 <FormField
                    control={form.control}
                    name="certifyingBody"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Zertifizierungsstelle</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || '--none--'}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Zertifizierer auswählen" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="--none--">Keine / Nicht zutreffend</SelectItem>
                                {certifyingBodies.map(body => (
                                    <SelectItem key={body.id} value={body.name}>{body.name}</SelectItem>
                                ))}
                                </SelectContent>
                            </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="documentUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dokument (PDF) *</FormLabel>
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
            </form>
          </Form>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">{i18n.cancel}</Button>
          </DialogClose>
          <Button type="submit" form="certificate-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? i18n.saveChanges : 'Zertifikat hinzufügen'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
