
'use client';

import { BegehungForm } from '@/components/begehung-form';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useI18n } from '@/hooks/use-i18n';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function NewBegehungPage() {
  const { i18n } = useI18n();

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
           <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard/begehungen">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Zurück</span>
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">Neue Begehung anlegen</h1>
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <BegehungForm />
      </main>
    </div>
  );
}
