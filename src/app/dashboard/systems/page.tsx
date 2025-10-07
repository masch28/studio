
'use client';
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarTrigger } from '@/components/ui/sidebar';

export default function SystemsPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">Anlageninventar</h1>
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <Card>
            <CardHeader>
                <CardTitle>Anlageninventar</CardTitle>
                <CardDescription>
                    Eine Übersicht über alle prüfpflichtigen Anlagen.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p>Dieses Modul befindet sich noch im Aufbau.</p>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
