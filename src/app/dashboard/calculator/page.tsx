
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

// This component now simply redirects to the new standalone calculator page.
export default function DashboardCalculatorPage() {
  useEffect(() => {
    redirect('/calculator');
  }, []);

  return null;
}
