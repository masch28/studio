
'use client';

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

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-sm">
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
          <div className="grid gap-2">
            <Label htmlFor="email">E-Mail</Label>
            <Input id="email" type="email" placeholder="max@mustermann.de" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Passwort</Label>
            <Input id="password" type="password" required />
             <div className="text-right text-sm">
                <Link href="#" className="underline text-muted-foreground hover:text-primary">
                    Passwort vergessen?
                </Link>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button className="w-full">Anmelden</Button>
           <div className="text-center text-sm">
              Noch kein Konto?{" "}
              <Link href="#" className="underline hover:text-primary">
                Registrieren
              </Link>
            </div>
        </CardFooter>
      </Card>
    </div>
  );
}
