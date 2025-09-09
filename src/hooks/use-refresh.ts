
'use client';

import { useContext } from 'react';
import { RefreshContext } from '@/components/refresh-provider';

export function useRefresh() {
  const context = useContext(RefreshContext);
  if (context === undefined) {
    throw new Error('useRefresh must be used within a RefreshProvider');
  }
  return context;
}
