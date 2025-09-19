'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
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
import { getResetTokenByToken, resetPasswordAction } from '@/lib/actions';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { notFound, useParams } from 'next/navigation';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Passwort zurücksetzen
    </Button>
  );
}

export default function ResetPasswordPage() {
  const [state, formAction] = useActionState(resetPasswordAction, undefined);
  const params = useParams<{ token: string }>();
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
        const tokenData = await getResetTokenByToken(params.token);
        if (tokenData && new Date(tokenData.expires) > new Date()) {
            setIsTokenValid(true);
        } else {
            setIsTokenValid(false);
        }
    });
  }, [params.token]);

  if (isTokenValid === null || isPending) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-8 w-8 animate-spin"/>
        </div>
    );
  }

  if (isTokenValid === false) {
    return (
        <div className="flex items-center justify-center min-h-screen">
             <Card className="w-full max-w-sm text-center">
                <CardHeader>
                     <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
                    <CardTitle>Ungültiger Link</CardTitle>
                    <CardDescription>Dieser Link zum Zurücksetzen des Passworts ist ungültig oder abgelaufen.</CardDescription>
                </CardHeader>
                <CardFooter>
                    <Button asChild className="w-full">
                        <Link href="/forgot-password">Neuen Link anfordern</Link>
                    </Button>
                </CardFooter>
             </Card>
        </div>
    );
  }


  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-sm">
        <form action={formAction}>
            <input type="hidden" name="token" value={params.token} />
            <CardHeader className="text-center">
                <div className="flex justify-center items-center gap-3 mb-4">
                    <QontrolXLogo />
                    <div>
                        <span className="font-headline text-2xl font-semibold tracking-tight">QontrolX</span>
                        <p className="text-xs font-light text-muted-foreground tracking-wider">QUALITYSOFT</p>
                    </div>
                </div>
              <CardTitle className="text-2xl">Passwort zurücksetzen</CardTitle>
              <CardDescription>
                Geben Sie ein neues Passwort für Ihr Konto ein.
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
                    <AlertTitle>Erfolg</AlertTitle>
                    <AlertDescription>
                        {state.message}
                    </AlertDescription>
                  </Alert>
              )}
                {!state?.success && (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="password">Neues Passwort</Label>
                            <Input id="password" name="password" type="password" required />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="confirmPassword">Neues Passwort bestätigen</Label>
                            <Input id="confirmPassword" name="confirmPassword" type="password" required />
                        </div>
                    </>
                )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
                {state?.success ? (
                     <Button asChild className="w-full">
                        <Link href="/login">Zum Login</Link>
                    </Button>
                ) : (
                    <SubmitButton />
                )}
            </CardFooter>
        </form>
      </Card>
    </div>
  );
}
