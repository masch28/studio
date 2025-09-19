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
import { requestPasswordResetAction } from '@/lib/actions';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Link zum Zurücksetzen senden
    </Button>
  );
}

export default function ForgotPasswordPage() {
  const [state, formAction] = useActionState(requestPasswordResetAction, undefined);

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
              <CardTitle className="text-2xl">Passwort vergessen</CardTitle>
              <CardDescription>
                Geben Sie Ihre E-Mail-Adresse ein, um einen Link zum Zurücksetzen Ihres Passworts zu erhalten.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {state?.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Fehler</AlertTitle>
                    <AlertDescription>
                        {state.error}
                    </AlertDescription>
                  </Alert>
              )}
               {state?.success && (
                  <Alert variant="default" className="border-green-500 text-green-700 dark:border-green-700 dark:text-green-300">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <AlertTitle>E-Mail gesendet</AlertTitle>
                    <AlertDescription>
                        {state.message}
                    </AlertDescription>
                  </Alert>
              )}
              <div className="grid gap-2">
                <Label htmlFor="email">E-Mail</Label>
                <Input id="email" name="email" type="email" placeholder="max@mustermann.de" required />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              {!state?.success && <SubmitButton />}
              <div className="text-sm">
                    <Link href="/login" className="underline text-muted-foreground hover:text-primary">
                        Zurück zum Login
                    </Link>
                </div>
            </CardFooter>
        </form>
      </Card>
    </div>
  );
}
