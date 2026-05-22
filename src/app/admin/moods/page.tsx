import { getMoodSettings, getBranches, getUnifiedItems } from '@/lib/data-service';
import { MoodAdminClient } from '@/components/admin/mood-admin-client';

export const revalidate = 0;

export default async function AdminMoodsPage() {
    const [settings, branches, unifiedItems] = await Promise.all([
        getMoodSettings(),
        getBranches(),
        getUnifiedItems(),
    ]);

    return (
        <div className="container mx-auto py-8">
            <h1 className="text-3xl font-bold mb-8">إدارة فلتر "مودك إيه" 🎭</h1>
            <MoodAdminClient
                initialSettings={settings}
                branches={branches}
                initialItems={unifiedItems}
            />
        </div>
    );
}
