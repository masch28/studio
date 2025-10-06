
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, PlusCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/data-table';
import { CorporationColumn as columns } from '@/components/corporation-column';
import { columns as evaluationColumns } from '@/components/supplier-evaluation-column';
import { SupplierCertificateForm } from '@/components/supplier-certificate-form';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/hooks/use-i18n';
import type { Corporation } from '@/lib/types';
import { getCorporationById } from '@/lib/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { EvaluationForm } from '@/components/evaluation-form';

interface CorporationDetailPageProps {
  params: { id: string };
}

const CorporationDetailPage: React.FC<CorporationDetailPageProps> = ({ params }) => {
  const { id } = params;
  const { toast } = useToast();
  const { i18n } = useI18n();
  const router = useRouter();

  const [corporation, setCorporation] = useState<Corporation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCertificateFormOpen, setIsCertificateFormOpen] = useState(false);
  const [isEvaluationFormOpen, setIsEvaluationFormOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const data = await getCorporationById(id);
      if (data) {
        setCorporation(data);
      } else {
        toast({
          variant: 'destructive',
          title: i18n.error,
          description: 'Service Provider not found.',
        });
        router.push('/dashboard/service-providers');
      }
      setIsLoading(false);
    };

    fetchData();
  }, [id, toast, i18n, router]);

  if (isLoading) {
    return (
        <div className="flex h-svh w-full items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
    );
  }
  
  if (!corporation) return null;


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between space-x-2">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{corporation.name}</h1>
             {corporation.status === 'Inactive' && <Badge variant="destructive">Inaktiv</Badge>}
             {corporation.rating !== 'N/A' && <Badge>{corporation.rating}</Badge>}
          </div>
          <p className="text-muted-foreground">
            {i18n.vendorNumber}: {corporation.vendorNumber || 'N/A'}
          </p>
        </div>
        <Button onClick={() => router.push(`/dashboard/service-providers/edit/${id}`)}>
          Bearbeiten
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Details zum Dienstleister.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-4">
              <Avatar>
                <AvatarImage src={`https://avatar.vercel.sh/${corporation.name}.png`} />
                <AvatarFallback>{corporation.name.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <p>
                <strong>{i18n.contactPerson}:</strong> {corporation.contactPerson || 'N/A'}
              </p>
            </div>
            <p>
              <strong>E-Mail:</strong> {corporation.email || 'N/A'}
            </p>
            <p>
              <strong>Telefon:</strong> {corporation.phone || 'N/A'}
            </p>
            <p>
              <strong>Adresse:</strong> {corporation.address}, {corporation.zip} {corporation.city}, {corporation.country}
            </p>
            <p>
              <strong>Website:</strong> {corporation.website || 'N/A'}
            </p>
            <p>
              <strong>Typ:</strong> {corporation.type || 'N/A'}
            </p>
            <p>
              <strong>Versicherungssumme:</strong> {corporation.standardInsuranceAmount || 'N/A'}
            </p>
             <p>
              <strong>Interner Kontakt:</strong> {corporation.internalContact?.name || 'N/A'}
            </p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader>
            <CardTitle>Bewertung</CardTitle>
            <CardDescription>Details zur Lieferantenbewertung.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
             <div className="flex items-center justify-between">
                <p>
                    <strong>Letzte Bewertung:</strong> {corporation.latestScore || 'N/A'}
                </p>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEvaluationFormOpen(true)}>
                                <PlusCircle className="h-4 w-4" />
                                <span className="sr-only">Neue Bewertung hinzufügen</span>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Neue Bewertung hinzufügen</p>
                        </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
             </div>
            <EvaluationForm corporationId={id} open={isEvaluationFormOpen} onOpenChange={setIsEvaluationFormOpen} onSuccess={() => router.refresh()} />
            <DataTable columns={evaluationColumns} data={corporation.evaluations || []} />
          </CardContent>
        </Card>
      </div>

       <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Zertifikate</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsCertificateFormOpen(true)}>
                    <PlusCircle className="h-4 w-4" />
                    <span className="sr-only">Neues Zertifikat hinzufügen</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Neues Zertifikat hinzufügen</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <CardDescription>Zertifikate für diesen Lieferanten.</CardDescription>
        </CardHeader>
        <CardContent>
            <SupplierCertificateForm corporationId={id} open={isCertificateFormOpen} onOpenChange={setIsCertificateFormOpen} onSuccess={() => router.refresh()} />
          <DataTable columns={columns} data={corporation.certificates || []} />
        </CardContent>
      </Card>
    </div>
  );
};

export default CorporationDetailPage;

    