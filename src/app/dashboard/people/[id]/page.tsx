

import { getPersonById } from '@/lib/data';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Mail, User, ShieldCheck } from 'lucide-react';
import { EditPersonButton } from '@/components/edit-person-button';
import { DeletePersonButton } from '@/components/delete-person-button';
import { Badge } from '@/components/ui/badge';
import type { Permission } from '@/lib/types';

interface PersonDetailPageProps {
    params: { id: string };
    permissions: Permission[];
}

export default async function PersonDetailPage({ params, permissions = [] }: PersonDetailPageProps) {
  const person = await getPersonById(params.id);
  if (!person) {
    notFound();
  }
  const hasPermission = (permission: Permission) => permissions.includes(permission);


  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/people">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to People</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{person.name}</h1>
                <p className="text-sm text-muted-foreground">Person Details</p>
            </div>
        </div>
        {hasPermission('canManagePeople') && (
            <div className='flex items-center gap-2'>
                <EditPersonButton person={person} />
                <DeletePersonButton personId={person.id} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
       <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
            <CardDescription>Contact details and role for {person.name}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p className="font-medium">{person.name}</p>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Email Address</p>
                    <a href={`mailto:${person.email}`} className="font-medium text-primary hover:underline">
                        {person.email}
                    </a>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Role</p>
                    <Badge variant={person.role === 'Admin' ? 'default' : person.role === 'User' ? 'secondary' : 'outline'}>{person.role}</Badge>
                </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
