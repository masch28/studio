
'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import { BegehungForm } from '@/components/begehung-form';
import { SidebarTrigger } from '@/components/ui/sidebar';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import type { Begehung } from '@/lib/types';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';

export default function EditBegehungPage() {
  const params = useParams<{ id: string }>();
  const db = useFirestore();
  const { data: begehung, loading } = useDoc<Begehung>(db ? doc(db, 'begehungen', params.id) : null);

  useEffect(() => {
    if (!loading && !begehung) {
      notFound();
    }
  }, [loading, begehung]);
  
  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
           <Button variant="outline" size="icon" asChild>
            <Link href={`/dashboard/begehungen/${params.id}`}>
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Zurück</span>
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">Begehung bearbeiten</h1>
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {loading || !begehung ? (
            <div className="flex h-full w-full items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        ) : (
            <BegehungForm begehung={begehung} />
        )}
      </main>
    </div>
  );
}
