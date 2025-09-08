import { getAllPeople } from '@/lib/data';
import { PeopleTable } from '@/components/people-table';
import { AddPersonButton } from '@/components/add-person-button';

export default async function PeoplePage() {
  const people = await getAllPeople();

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">People</h1>
        <div className="flex items-center gap-2">
          <AddPersonButton />
        </div>
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <PeopleTable people={people} />
      </main>
    </div>
  );
}
