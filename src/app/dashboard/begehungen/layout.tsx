
'use client';

import { PermissionsProvider } from '@/components/permissions-provider';
import { RefreshProvider } from '@/components/refresh-provider';
import { FirebaseClientProvider } from '@/firebase';

export default function BegehungenLayout({ children }: { children: React.ReactNode }) {
    return (
        <FirebaseClientProvider>
            <RefreshProvider>
                <PermissionsProvider>
                    {children}
                </PermissionsProvider>
            </RefreshProvider>
        </FirebaseClientProvider>
    )
}
