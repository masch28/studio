
'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { QontrolXLogo } from "@/components/qontrolx-logo";
import { registerAction } from '@/lib/actions';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Konto erstellen
    </Button>
  );
}

export default function RegisterPage() {
  const [state, formAction] = useActionState(registerAction, undefined);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-sm">
        <form action={formAction}>
          <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-3 mb-4">
              <QontrolXLogo />
              <div>
                <span className="font-headline text-2xl font-semibold tracking-tight">QontrolX</span>
                <p className="text-xs font-light text-muted-foreground tracking-wider">QUALITYSOFT</p>
              </div>
            </div>
            <CardTitle className="text-2xl">Konto erstellen</CardTitle>
            <CardDescription>
              Füllen Sie die untenstehenden Felder aus, um ein neues Konto zu erstellen.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
             {state?.error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Registrierung fehlgeschlagen</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            )}
             {state?.success && (
                <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Registrierung erfolgreich</AlertTitle>
                    <AlertDescription>
                        Ihr Konto wurde erstellt. Sie können sich jetzt anmelden.
                    </AlertDescription>
                </Alert>
            )}
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" placeholder="Max Mustermann" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">E-Mail</Label>
              <Input id="email" name="email" type="email" placeholder="max@mustermann.de" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Passwort</Label>
              <Input id="password" name="password" type="password" required />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <SubmitButton />
            <div className="text-center text-sm">
              Bereits ein Konto?{" "}
              <Link href="/login" className="underline hover:text-primary">
                Anmelden
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
