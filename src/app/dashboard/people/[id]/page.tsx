
'use client';

import { getPersonById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Mail, User, ShieldCheck, Loader2, Phone } from 'lucide-react';
import { EditPersonButton } from '@/components/edit-person-button';
import { DeletePersonButton } from '@/components/delete-person-button';
import { Badge } from '@/components/ui/badge';
import type { Person, UserRole } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useState, useEffect } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { useRefresh } from '@/hooks/use-refresh';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function PersonDetailPage() {
    const { i18n } = useI18n();
    const params = useParams<{ id: string }>();
    const [person, setPerson] = useState<Person | null>(null);
    const { hasPermission } = usePermissions();
    const { refreshKey } = useRefresh();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const personData = await getPersonById(params.id);
            if (!personData) {
                notFound();
            }
            setPerson(personData);
            setLoading(false);
        }
        fetchData();
    }, [params.id, refreshKey]);


  if (loading || !person) {
    return (
        <div className="flex h-full w-full items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  const role = person.role as UserRole;
  const variant = role === 'Admin' ? 'default' : role === 'User' ? 'secondary' : 'outline';
  const translatedRole = i18n[role.toLowerCase() as keyof typeof i18n] || role;

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/people">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">{i18n.back}</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{person.name}</h1>
                <p className="text-sm text-muted-foreground">{i18n.personDetails}</p>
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
            <CardTitle>{i18n.contactInfo}</CardTitle>
            <CardDescription>{i18n.contactDetailsAndRoleFor.replace('{personName}', person.name)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.fullName}</p>
                    <p className="font-medium">{person.name}</p>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.emailAddress}</p>
                    <a href={`mailto:${person.email}`} className="font-medium text-primary hover:underline">
                        {person.email}
                    </a>
                </div>
            </div>
            {person.phone && (
              <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">{i18n.phoneNumber}</p>
                  <p className="font-medium">{person.phone}</p>
                </div>
              </div>
            )}
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">{i18n.role}</p>
                    <Badge variant={variant as any}>{translatedRole}</Badge>
                </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
