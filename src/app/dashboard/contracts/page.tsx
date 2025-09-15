
'use client';
import { getAllServiceContracts } from '@/lib/actions';
import { ContractsTable } from '@/components/contracts-table';
import { AddContractButton } from '@/components/add-contract-button';
import { usePermissions } from '@/hooks/use-permissions';
import { useState, useEffect } from 'react';
import type { ServiceContract } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';


export default function ContractsPage() {
  const [contracts, setContracts] = useState<ServiceContract[]>([]);
  const { hasPermission } = usePermissions();
  const { i18n } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
        const data = await getAllServiceContracts();
        setContracts(data);
    }
    fetchData();
  }, [refreshKey]);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{i18n.contracts}</h1>
        {hasPermission('canManageContracts') && (
            <div className="flex items-center gap-2">
                <AddContractButton onContractAdd={triggerRefresh} />
            </div>
        )}
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <ContractsTable contracts={contracts} onActionSuccess={triggerRefresh} />
      </main>
    </div>
  );
}
