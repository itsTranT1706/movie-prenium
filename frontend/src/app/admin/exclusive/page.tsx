import { ExclusiveManagementClient } from '@/features/admin/exclusive/components/exclusive-management-client';

export const metadata = {
    title: 'Phim đặc quyền - Admin Panel',
    description: 'Liên kết phim trong CMS với danh mục phim của web.',
};

export default function ExclusiveAdminPage() {
    return <ExclusiveManagementClient />;
}
