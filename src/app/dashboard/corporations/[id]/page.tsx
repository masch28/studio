

'use client';
import { getCorporationById } from '@/lib/data';
import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Mail, Phone, User, Home } from 'lucide-react';
import { EditCorporationButton } from '@/components/edit-corporation-button';
import { DeleteCorporationButton } from '@/components/delete-corporation-button';
import type { Permission, Corporation } from '@/lib/types';
import { useEffect, useState } from 'react';

interface CorporationDetailPageProps {
    permissions: Permission[];
}


export default function CorporationDetailPage({ permissions = [] }: CorporationDetailPageProps) {
  const params = useParams<{ id: string }>();
  const [corporation, setCorporation] = useState<Corporation | null>(null);

  useEffect(() => {
    async function fetchCorporation() {
        const corpData = await getCorporationById(params.id);
        if(!corpData) {
            notFound();
        }
        setCorporation(corpData);
    }
    fetchCorporation();
  }, [params.id]);


  if (!corporation) {
    return <div>Loading...</div>;
  }
  
  const hasPermission = (permission: Permission) => permissions.includes(permission);

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href="/dashboard/corporations">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Corporations</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-xl font-semibold tracking-tight">{corporation.name}</h1>
                <p className="text-sm text-muted-foreground">Corporation Details</p>
            </div>
        </div>
        {hasPermission('canManageCorporations') && (
            <div className='flex items-center gap-2'>
                <EditCorporationButton corporation={corporation} />
                <DeleteCorporationButton corporationId={corporation.id} redirectOnDelete />
            </div>
        )}
      </header>
       <main className="flex-1 space-y-6 overflow-auto p-4 sm:p-6">
       <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
            <CardDescription>Primary contact and location details for {corporation.name}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Contact Person</p>
                    <p className="font-medium">{corporation.contactPerson}</p>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Email Address</p>
                    <a href={`mailto:${corporation.email}`} className="font-medium text-primary hover:underline">
                        {corporation.email}
                    </a>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Phone Number</p>
                    <p className="font-medium">{corporation.phone}</p>
                </div>
            </div>
             <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <Home className="h-5 w-5 text-muted-foreground" />
                <div>
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium">{corporation.address}</p>
                    <p className="font-medium">{corporation.city}, {corporation.state} {corporation.zip}</p>
                </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
