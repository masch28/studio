
'use client';

import { usePermissionsContext } from '@/components/permissions-provider';

export const usePermissions = () => {
  const context = usePermissionsContext();
  return context;
};
