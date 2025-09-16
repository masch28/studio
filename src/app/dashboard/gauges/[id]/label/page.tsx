
'use client';

import { getGaugeById } from '@/lib/actions';
import { notFound, useParams } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import type { Gauge } from '@/lib/types';
import QRCode from 'react-qr-code';
import { Button } from '@/components/ui/button';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { useI18n } from '@/hooks/use-i18n';

function GaugeWiseIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-primary h-5 w-5"
    >
      <path
        d="M12 3C13.0982 5.38972 15.6103 7 18.5 7C20.2849 7 21.8315 6.36817 23 5.38972"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 3C10.9018 5.38972 8.38972 7 5.5 7C3.71507 7 2.16853 6.36817 1 5.38972"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 21V9.5C12 8.39543 12.8954 7.5 14 7.5C15.1046 7.5 16 8.39543 16 9.5V11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 21V9.5C12 8.39543 11.1046 7.5 10 7.5C8.89543 7.5 8 9.5V11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


export default function GaugeLabelPage() {
  const params = useParams<{ id: string }>();
  const [gauge, setGauge] = useState<Gauge | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrUrl, setQrUrl] = useState('');
  const { i18n, language } = useI18n();

  const handlePrint = () => {
    window.print();
  };


  useEffect(() => {
    async function fetchData() {
        if (params.id) {
            try {
                const gaugeData = await getGaugeById(params.id);
                if (!gaugeData) {
                    notFound();
                } else {
                    setGauge(gaugeData);
                    // Ensure this runs only on the client-side
                    setQrUrl(window.location.origin + `/dashboard/gauges/${params.id}`);
                }
            } catch (err) {
                notFound();
            } finally {
                setLoading(false);
            }
        }
    }
    fetchData();
  }, [params.id]);

  if (loading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (!gauge) {
    return notFound();
  }
  
  const dateFormat = language === 'de' ? "'KW' II, yyyy" : "'CW' II, yyyy";
  const locale = language === 'de' ? de : enUS;

  return (
    <div className="bg-muted min-h-screen p-8 print:bg-white">
        <div className="max-w-md mx-auto text-center print:m-0 print:p-0">
            <div className="print:hidden mb-8">
              <h1 className="text-2xl font-bold tracking-tight mb-2">Print Gauge Label</h1>
              <p className="text-muted-foreground">
                  Use the button below to print this label. You can then attach it to the physical gauge for easy identification and tracking.
              </p>
            </div>
            <div 
                className="bg-white p-2 rounded-md shadow-md w-[180px] h-[120px] mx-auto text-black text-left flex flex-col justify-between print:shadow-none print:border print:border-black print:rounded-none"
            >
                <div>
                    <div className='flex items-start justify-between'>
                        <h2 className="text-lg font-bold leading-tight">{gauge.itemNumber}</h2>
                        <GaugeWiseIcon />
                    </div>
                    <p className="text-xs text-gray-500 leading-tight truncate">{gauge.name}</p>
                </div>

                 <div className="flex justify-between items-end gap-2">
                    <div className='text-left'>
                         <p className="text-[10px] text-gray-600">{i18n.nextCalibration}</p>
                        <p className="text-sm font-bold leading-tight">
                            {format(new Date(gauge.nextCalibrationDate), dateFormat, { locale })}
                        </p>
                    </div>
                    <div className="self-end">
                        {qrUrl ? (
                            <QRCode
                                value={qrUrl}
                                size={50}
                                style={{ height: "auto", maxWidth: "100%", width: "50px" }}
                                viewBox={`0 0 256 256`}
                            />
                        ) : (
                            <div className="w-[50px] h-[50px] bg-gray-200 animate-pulse rounded-md" />
                        )}
                    </div>
                </div>
            </div>

            <Button onClick={handlePrint} className="mt-8 print:hidden">
                <Printer className="mr-2 h-4 w-4" />
                Print Label
            </Button>
        </div>
    </div>
  );
}
