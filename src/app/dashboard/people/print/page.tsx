
'use client';

import { useEffect, useState } from 'react';
import { getAllPeople } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Person, UserRole } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function PeoplePrintPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const data = await getAllPeople();
        setPeople(data);
        setLoading(false);
    }
    fetchData();
  }, []);
  
  const handlePrint = () => {
    window.print();
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.people}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.people}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(people.length))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{i18n.name}</TableHead>
                                <TableHead>{i18n.email}</TableHead>
                                <TableHead>{i18n.role}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {people.length > 0 ? (
                            people.map((person) => {
                                const role = person.role as UserRole;
                                const variant = role === 'Admin' ? 'default' : role === 'User' ? 'secondary' : 'outline';
                                const translatedRole = i18n[role.toLowerCase() as keyof typeof i18n] || role;
                                return (
                                <TableRow key={person.id}>
                                    <TableCell>{person.name}</TableCell>
                                    <TableCell>{person.email}</TableCell>
                                    <TableCell><Badge variant={variant as any}>{translatedRole}</Badge></TableCell>
                                </TableRow>
                                )
                            })
                            ) : (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center h-24">
                                {i18n.noPeopleFound}
                                </TableCell>
                            </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
