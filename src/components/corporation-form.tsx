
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
} from '@/components/ui/dialog';
import type { Corporation } from '@/lib/types';
import { createCorporationAction, updateCorporationAction } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';

const corporationFormSchema = z.object({
  name: z.string().min(1, 'Corporation name is required.'),
  contactPerson: z.string().min(1, 'Contact person is required.'),
  email: z.string().email('Invalid email address.'),
  phone: z.string().min(1, 'Phone number is required.'),
});

type CorporationFormValues = z.infer<typeof corporationFormSchema>;

interface CorporationFormProps {
  corporation?: Corporation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CorporationForm({ corporation, open, onOpenChange }: CorporationFormProps) {
  const { toast } = useToast();
  const isEditMode = !!corporation;

  const form = useForm<CorporationFormValues>({
    resolver: zodResolver(corporationFormSchema),
    defaultValues: {
      name: corporation?.name ?? '',
      contactPerson: corporation?.contactPerson ?? '',
      email: corporation?.email ?? '',
      phone: corporation?.phone ?? '',
    },
  });

  const onSubmit = async (values: CorporationFormValues) => {
    const action = isEditMode ? updateCorporationAction.bind(null, corporation.id) : createCorporationAction;
    const result = await action(values);

    if (result.success) {
      toast({
        title: isEditMode ? 'Corporation Updated' : 'Corporation Created',
        description: 'The corporation data has been saved.',
      });
      onOpenChange(false);
      form.reset();
    } else {
       toast({
        variant: 'destructive',
        title: 'Something went wrong',
        description: result.message || 'There was a problem with your request.',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Corporation' : 'Add New Corporation'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Make changes to the corporation details below.' : 'Fill in the details for the new corporation.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Corporation Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Precision Metrology" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactPerson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Person</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Dr. Evelyn Reed" {...field} />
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
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="e.g., contact@example.com" {...field} />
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
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., 555-0101" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? 'Save Changes' : 'Create Corporation'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
