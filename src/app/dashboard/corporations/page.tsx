
import { getAllCorporations } from '@/lib/data';
import { CorporationTable } from '@/components/corporation-table';
import { AddCorporationButton } from '@/components/add-corporation-button';
import type { Permission } from '@/lib/types';

interface CorporationsPageProps {
    permissions: Permission[];
}

export default async function CorporationsPage({ permissions = [] }: CorporationsPageProps) {
  const corporations = await getAllCorporations();
  const hasPermission = (permission: Permission) => permissions.includes(permission);


  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">Corporations</h1>
        {hasPermission('canManageCorporations') && (
            <div className="flex items-center gap-2">
                <AddCorporationButton />
            </div>
        )}
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <CorporationTable corporations={corporations} />
      </main>
    </div>
  );
}
