
'use client';

import React, { createContext, useState, useEffect } from 'react';
import { getRolePermissions } from '@/lib/actions';
import type { UserRole, Permission } from '@/lib/types';

type PermissionsContextType = {
  role: UserRole;
  permissions: Permission[];
  hasPermission: (permission: Permission) => boolean;
};

const PermissionsContext = createContext<PermissionsContextType>({
  role: 'User',
  permissions: [],
  hasPermission: () => false,
});

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  // TODO: Replace this with a real authentication check
  const currentUserRole: UserRole = 'Admin';
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [role, setRole] = useState<UserRole>(currentUserRole);

  useEffect(() => {
    const fetchPermissions = async () => {
      const allPermissions = await getRolePermissions();
      setPermissions(allPermissions[role] ?? []);
    };
    fetchPermissions();
  }, [role]);

  const hasPermission = (permission: Permission) => {
    return permissions.includes(permission);
  };

  const value = {
    role,
    permissions,
    hasPermission,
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

    