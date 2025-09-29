

'use client';

import React, { createContext, useState, useEffect } from 'react';
import { getLicense, getRolePermissions } from '@/lib/actions';
import type { UserRole, Permission, LicenseTier } from '@/lib/types';
import { useRefresh } from '@/hooks/use-refresh';

type PermissionsContextType = {
  role: UserRole;
  permissions: Permission[];
  hasPermission: (permission: Permission) => boolean;
  licenseTier: LicenseTier;
  isLicenseActive: boolean;
};

const PermissionsContext = createContext<PermissionsContextType>({
  role: 'User',
  permissions: [],
  hasPermission: () => false,
  licenseTier: 'Inactive',
  isLicenseActive: false,
});

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  // TODO: Replace this with a real authentication check
  const currentUserRole: UserRole = 'Admin';
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [role, setRole] = useState<UserRole>(currentUserRole);
  const [licenseTier, setLicenseTier] = useState<LicenseTier>('Inactive');
  const { refreshKey } = useRefresh();

  useEffect(() => {
    const fetchPermissionsAndLicense = async () => {
      const [allPermissions, license] = await Promise.all([
        getRolePermissions(),
        getLicense(),
      ]);
      setLicenseTier(license.tier);
      
      let finalPermissions: Permission[] = [];
      if (license.tier === 'Pro') {
        finalPermissions = allPermissions[role] ?? [];
      } else if (license.tier === 'Basic') {
        const basicPermissions: Permission[] = ['canCreateEditGauges'];
        // Ensure only allowed permissions are granted for Basic tier
        finalPermissions = (allPermissions[role] ?? []).filter(p => basicPermissions.includes(p));
      }
      
      setPermissions(finalPermissions);
    };
    fetchPermissionsAndLicense();
  }, [role, refreshKey]);

  const hasPermission = (permission: Permission) => {
    return permissions.includes(permission);
  };
  
  const isLicenseActive = licenseTier !== 'Inactive' && licenseTier !== 'Expired';

  const value = {
    role,
    permissions,
    hasPermission,
    licenseTier,
    isLicenseActive
  };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
}

export const usePermissionsContext = () => {
    const context = React.useContext(PermissionsContext);
    if (context === undefined) {
        throw new Error('usePermissionsContext must be used within a PermissionsProvider');
    }
    return context;
};
