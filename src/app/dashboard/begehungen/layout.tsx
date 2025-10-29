
import { PermissionsProvider } from '@/components/permissions-provider';
import { RefreshProvider } from '@/components/refresh-provider';

export default function BegehungenLayout({ children }: { children: React.ReactNode }) {
    return (
        <RefreshProvider>
            <PermissionsProvider>
                {children}
            </PermissionsProvider>
        </RefreshProvider>
    )
}
