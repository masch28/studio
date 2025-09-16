
'use client';
import { getAllPeople } from '@/lib/actions';
import { PeopleTable } from '@/components/people-table';
import { AddPersonButton } from '@/components/add-person-button';
import { usePermissions } from '@/hooks/use-permissions';
import { useEffect, useState } from 'react';
import type { Person } from '@/lib/types';
import { useI18n } from '@/hooks/use-i18n';
import { useRefresh } from '@/hooks/use-refresh';


export default function PeoplePage() {
  const [people, setPeople] = useState<Person[]>([]);
  const { hasPermission } = usePermissions();
  const { i18n } = useI18n();
  const { refreshKey, triggerRefresh } = useRefresh();
  
  useEffect(() => {
    async function fetchData() {
        const data = await getAllPeople();
        setPeople(data);
    }
    fetchData();
  }, [refreshKey]);

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <h1 className="text-xl font-semibold">{i18n.people}</h1>
        {hasPermission('canManagePeople') && (
          <div className="flex items-center gap-2">
            <AddPersonButton onPersonAdd={triggerRefresh} />
          </div>
        )}
      </header>
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <PeopleTable people={people} />
      </main>
    </div>
  );
}
