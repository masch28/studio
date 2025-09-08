
import { getAllCorporations } from '@/lib/data';
import { CorporationTable } from '@/components/corporation-table';
import { AddCorporationButton } from '@/components/add-corporation-button';

export default async function CorporationsPage() {
  const corporations = await getAllCorporations();

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">Corporations</h1>
        <div className="flex items-center gap-2">
          <AddCorporationButton />
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <CorporationTable corporations={corporations} />
      </main>
    </div>
  );
}
