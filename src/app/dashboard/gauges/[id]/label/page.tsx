
'use client';

import { getGaugeById } from '@/lib/data';
import { notFound, useParams } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import type { Gauge } from '@/lib/types';
import QRCode from 'react-qr-code';
import { Button } from '@/components/ui/button';
import { Printer, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

function GaugeWiseIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-primary"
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

  const labelRef = useRef(null);

  const handlePrint = () => {
    window.print();
  };


  useEffect(() => {
    if (params.id) {
      getGaugeById(params.id)
        .then(gaugeData => {
          if (!gaugeData) {
            notFound();
          } else {
            setGauge(gaugeData);
            setQrUrl(window.location.origin + `/dashboard/gauges/${params.id}`);
          }
        })
        .finally(() => setLoading(false));
    }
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

  return (
    <div className="bg-muted min-h-screen p-8 print:bg-white">
        <div className="max-w-md mx-auto text-center print:m-0 print:p-0">
            <div className="print:hidden">
              <h1 className="text-2xl font-bold tracking-tight mb-2">Print Gauge Label</h1>
              <p className="text-muted-foreground mb-8">
                  Use the button below to print this label. You can then attach it to the physical gauge for easy identification and tracking.
              </p>
            </div>
            <div 
                ref={labelRef} 
                className="bg-white p-4 rounded-lg shadow-md w-[320px] h-[200px] mx-auto text-black text-left flex flex-col justify-between print:shadow-none print:border print:border-black print:rounded-none"
            >
                <div className='flex items-start justify-between'>
                    <div>
                        <h2 className="text-xl font-bold leading-tight truncate max-w-[180px]">{gauge.name}</h2>
                        <p className="text-sm text-gray-600">Item #: {gauge.itemNumber}</p>
                    </div>
                     <GaugeWiseIcon />
                </div>
                 <div className="flex justify-between items-end">
                    <div className='text-center'>
                         <p className="text-xs text-gray-600">Next Cal.</p>
                        <p className="text-lg font-bold leading-tight">
                            {format(new Date(gauge.nextCalibrationDate), "'CW' II, yyyy")}
                        </p>
                    </div>
                    <div className="self-center">
                        {qrUrl ? (
                            <QRCode
                                value={qrUrl}
                                size={80}
                                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                viewBox={`0 0 256 256`}
                            />
                        ) : (
                            <div className="w-[80px] h-[80px] bg-gray-200 animate-pulse rounded-md" />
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
