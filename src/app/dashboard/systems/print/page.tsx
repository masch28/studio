
'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAllSystems } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import type { PlantSystem } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { Card, CardContent } from '@/components/ui/card';

function SystemsPrintContent() {
  const [systems, setSystems] = useState<PlantSystem[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const data = await getAllSystems();
        data.sort((a, b) => a.internalId.localeCompare(b.internalId));
        setSystems(data);
        setLoading(false);
    }
    fetchData();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4 text-lg">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 print:p-0">
      <header className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">{i18n.printPreview}: Anlageninventar</h1>
        <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {i18n.printList}
        </Button>
      </header>
       <div className="prose-sm dark:prose-invert max-w-none">
             <div className="mb-8">
                <h1 className="text-2xl font-bold">Anlageninventar</h1>
                <p className="text-muted-foreground">{i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))} {i18n.foundItems.replace('{count}', String(systems.length))}</p>
            </div>
            <Card className="shadow-none border">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ID</TableHead>
                                <TableHead>Anlage</TableHead>
                                <TableHead>Standort</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Nächste Prüfung</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {systems.length > 0 ? (
                            systems.map((system) => (
                                <TableRow key={system.id}>
                                <TableCell>{system.internalId}</TableCell>
                                <TableCell>{system.name}</TableCell>
                                <TableCell>{system.location}</TableCell>
                                <TableCell>
                                    <GaugeStatusBadge status={system.status} />
                                </TableCell>
                                <TableCell>{format(new Date(system.nextInspectionDate), 'P', { locale })}</TableCell>
                                </TableRow>
                            ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center h-24">
                                    Keine Anlagen gefunden.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
  )
}


export default function SystemsPrintPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <SystemsPrintContent />
        </Suspense>
    )
}
