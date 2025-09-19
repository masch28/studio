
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
import { loginAction } from '@/lib/actions';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Anmelden
    </Button>
  );
}


export default function LoginPage() {
  const [state, formAction] = useActionState(loginAction, undefined);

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
              <CardTitle className="text-2xl">Anmelden</CardTitle>
              <CardDescription>
                Geben Sie Ihre E-Mail-Adresse und Ihr Passwort ein, um sich anzumelden.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {state?.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Login fehlgeschlagen</AlertTitle>
                    <AlertDescription>
                        {state.error}
                    </AlertDescription>
                  </Alert>
              )}
              <div className="grid gap-2">
                <Label htmlFor="email">E-Mail</Label>
                <Input id="email" name="email" type="email" placeholder="max@mustermann.de" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Passwort</Label>
                <Input id="password" name="password" type="password" required />
                 <div className="text-right text-sm">
                    <Link href="#" className="underline text-muted-foreground hover:text-primary">
                        Passwort vergessen?
                    </Link>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <SubmitButton />
               <div className="text-center text-sm">
                  Noch kein Konto?{" "}
                  <Link href="/register" className="underline hover:text-primary">
                    Registrieren
                  </Link>
                </div>
            </CardFooter>
        </form>
      </Card>
    </div>
  );
}
