
'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, Loader2, Search } from 'lucide-react';
import { findGaugeByItemNumberAction } from '@/lib/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { SidebarTrigger } from '@/components/ui/sidebar';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      <Search className="mr-2 h-4 w-4" />
      Prüfmittel suchen
    </Button>
  );
}

export default function QuickSearchPage() {
  const [state, formAction] = useActionState(findGaugeByItemNumberAction, undefined);

  return (
    <div className="flex h-full flex-col">
       <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4 sm:px-6">
        <SidebarTrigger />
        <h1 className="text-xl font-semibold">Schnellsuche</h1>
      </header>
       <main className="flex-1 overflow-auto p-4 sm:p-6">
            <form action={formAction} className="max-w-md space-y-4">
                <p className="text-muted-foreground">
                    Geben Sie die Prüfmittelnummer ein, um direkt zur Detailseite zu gelangen. Die Eingabe von "PM-" ist optional.
                </p>
                <div className="flex items-start gap-2">
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="itemNumber" className="sr-only">Prüfmittelnummer</Label>
                        <Input 
                            id="itemNumber" 
                            name="itemNumber" 
                            type="text" 
                            placeholder="Prüfmittelnummer eingeben..." 
                            required 
                            className="text-lg h-12"
                        />
                    </div>
                    <SubmitButton />
                </div>
                 {state?.error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Fehler</AlertTitle>
                        <AlertDescription>
                            {state.error}
                        </AlertDescription>
                    </Alert>
                )}
            </form>
       </main>
    </div>
  );
}
