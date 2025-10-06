

'use client';

import { useEffect, useState } from 'react';
import { getAllCorporations } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { Corporation } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ServiceProvidersPrintPage() {
  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [loading, setLoading] = useState(true);
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const data = await getAllCorporations();
        setCorporations(data);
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
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: {i18n.serviceProviders}</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">{i18n.serviceProviders}</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(corporations.length))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{i18n.name}</TableHead>
                                <TableHead>{i18n.status}</TableHead>
                                <TableHead>{i18n.contactPerson}</TableHead>
                                <TableHead>{i18n.contactInfo}</TableHead>
                                <TableHead>{i18n.address}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {corporations.length > 0 ? (
                            corporations.map((corp) => (
                                <TableRow key={corp.id}>
                                    <TableCell>{corp.name}</TableCell>
                                    <TableCell>
                                      <Badge variant={corp.status === 'Active' ? 'secondary' : 'outline'}>
                                        {i18n[corp.status.toLowerCase() as keyof typeof i18n] || corp.status}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>{corp.contactPerson}</TableCell>
                                    <TableCell>
                                        <div>{corp.email}</div>
                                        <div className="text-xs text-muted-foreground print:text-black">{corp.phone}</div>
                                        {corp.website && <div className="text-xs text-muted-foreground print:text-black">{corp.website}</div>}
                                    </TableCell>
                                    <TableCell>
                                        <div>{corp.address}</div>
                                        <div className="text-xs text-muted-foreground print:text-black">{corp.zip} {corp.city}</div>
                                        {corp.country && <div className="text-xs text-muted-foreground print:text-black">{corp.country}</div>}
                                    </TableCell>
                                </TableRow>
                            ))
                            ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center h-24">
                                {i18n.noResults}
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
