import { UsersManagementClient } from '@/features/admin/components/users-management-client';

export const metadata = {
    title: 'Quản lý người dùng - Admin Panel',
    description: 'Nâng cấp, hạ cấp gói thành viên và quản lý quyền hạn người dùng.',
};

export default function UsersAdminPage() {
    return <UsersManagementClient />;
}
