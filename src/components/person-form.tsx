
'use client';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Person, PersonFormData } from '@/lib/types';
import { USER_ROLES } from '@/lib/types';
import { createPersonAction, updatePersonAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';

const personFormSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  email: z.string().email('Invalid email address.'),
  phone: z.string().optional(),
  role: z.enum(USER_ROLES, { required_error: 'A role is required.'}),
  password: z.string().optional(),
});

const newPersonFormSchema = personFormSchema.extend({
    password: z.string().min(8, 'Password must be at least 8 characters.'),
});

interface PersonFormProps {
  person?: Person;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function PersonForm({ person, open, onOpenChange, onSuccess }: PersonFormProps) {
  const { toast } = useToast();
  const { i18n } = useI18n();
  const isEditMode = !!person;

  const form = useForm<PersonFormData>({
    resolver: zodResolver(isEditMode ? personFormSchema : newPersonFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'Contact',
      password: '',
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: person?.name ?? '',
        email: person?.email ?? '',
        phone: person?.phone ?? '',
        role: person?.role ?? 'Contact',
        password: '',
      });
    }
  }, [open, person, form]);


  const onSubmit = async (values: PersonFormData) => {
    const action = isEditMode ? updatePersonAction.bind(null, person!.id) : createPersonAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? i18n.personUpdated : i18n.personCreated,
        description: i18n.personSaved,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? i18n.editPerson : i18n.addNewPerson}</DialogTitle>
          <DialogDescription>
            {isEditMode ? i18n.makeChangesToPerson : i18n.fillInPersonDetails}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.fullName} *</FormLabel>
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
                    <FormLabel>{i18n.emailAddress} *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder={i18n.personEmailPlaceholder} {...field} />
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
                      <Input type="tel" placeholder={i18n.phonePlaceholder} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                        {isEditMode ? 'Neues Passwort' : 'Passwort'}
                        {!isEditMode && ' *'}
                    </FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n.role} *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={i18n.selectRole} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {USER_ROLES.map(role => (
                          <SelectItem key={role} value={role}>{i18n[role.toLowerCase() as keyof typeof i18n] || role}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {i18n.cancel}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEditMode ? i18n.saveChanges : i18n.createPerson}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
