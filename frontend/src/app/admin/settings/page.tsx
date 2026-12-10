'use client';

/**
 * Settings screen (mockup). Values live in local state only; nothing is read from
 * or saved to the backend. Fields mirror real switches the system has today
 * (ENABLE_CRON_JOBS, movie-sync schedule, Telegram backup, watch reminder) so the
 * screen can be wired to an API later without changing its shape.
 */

import { useState } from 'react';
import { Bell, CloudUpload, Database, Globe, RefreshCw, Save, Shield } from 'lucide-react';
import { AdminNotice, AdminPageHeader, StatusLabel } from '@/features/admin/components/admin-ui';
import { Badge } from '@/features/admin/ui/badge';
import { Button } from '@/features/admin/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/features/admin/ui/card';
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldSeparator,
} from '@/features/admin/ui/field';
import { Input } from '@/features/admin/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/features/admin/ui/select';
import { Switch } from '@/features/admin/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/features/admin/ui/tabs';
import { Textarea } from '@/features/admin/ui/textarea';

/** One row: label + description on the left, control on the right. */
function SettingRow({
    id,
    label,
    description,
    children,
}: {
    id: string;
    label: string;
    description?: string;
    children: React.ReactNode;
}) {
    return (
        <Field orientation="horizontal" className="items-center justify-between gap-6">
            <FieldContent>
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {description && <FieldDescription>{description}</FieldDescription>}
            </FieldContent>
            <div className="shrink-0">{children}</div>
        </Field>
    );
}

function Section({
    title,
    description,
    children,
    footer,
}: {
    title: string;
    description?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                {description && <CardDescription>{description}</CardDescription>}
            </CardHeader>
            <CardContent>
                <FieldGroup>{children}</FieldGroup>
            </CardContent>
            {footer && <CardFooter className="justify-end gap-2 border-t">{footer}</CardFooter>}
        </Card>
    );
}

const SYNC_SCHEDULES = [
    { value: '15m', label: 'Mỗi 15 phút' },
    { value: '1h', label: 'Mỗi giờ' },
    { value: '6h', label: 'Mỗi 6 giờ' },
    { value: '1d', label: 'Mỗi ngày lúc 03:00' },
];

const BACKUP_SCHEDULES = [
    { value: 'off', label: 'Tắt' },
    { value: 'daily', label: 'Hằng ngày' },
    { value: 'weekly', label: 'Hằng tuần, Chủ nhật 07:00' },
];

export default function AdminSettingsPage() {
    const [s, setS] = useState({
        siteName: 'PhePhim',
        siteDescription: 'Xem phim online chất lượng cao, Vietsub, thuyết minh.',
        supportEmail: 'support@phephim.com',
        maintenance: false,
        allowSignup: true,
        requireActivation: true,
        cronEnabled: false,
        syncSchedule: '6h',
        syncPages: '3',
        uploadImagesToB2: true,
        reminderEnabled: true,
        reminderHour: '09:00',
        pushEnabled: true,
        newEpisodeAlerts: true,
        weeklyDigest: false,
        recaptcha: true,
        maxDevices: '3',
        sessionDays: '30',
        backupSchedule: 'weekly',
        backupChunkMb: '45',
    });
    const [dirty, setDirty] = useState(false);

    const set = <K extends keyof typeof s>(key: K, value: (typeof s)[K]) => {
        setS((prev) => ({ ...prev, [key]: value }));
        setDirty(true);
    };

    const saveBar = (
        <>
            <Button variant="ghost" disabled={!dirty} onClick={() => setDirty(false)}>
                Huỷ thay đổi
            </Button>
            <Button disabled title="Mockup: chưa nối API lưu cài đặt">
                <Save />
                Lưu
            </Button>
        </>
    );

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Cài đặt"
                description="Cấu hình chung của hệ thống, đồng bộ phim, thông báo, bảo mật và sao lưu."
                actions={
                    <Badge variant="outline" className="h-7 px-2.5 text-ad-muted-foreground">
                        Mockup, chưa lưu được
                    </Badge>
                }
            />

            <Tabs defaultValue="general" className="gap-6">
                <TabsList variant="line" className="w-full justify-start border-b *:data-[slot=tabs-trigger]:flex-none *:data-[slot=tabs-trigger]:px-3">
                    <TabsTrigger value="general">
                        <Globe />
                        Chung
                    </TabsTrigger>
                    <TabsTrigger value="sync">
                        <RefreshCw />
                        Đồng bộ và cron
                    </TabsTrigger>
                    <TabsTrigger value="notifications">
                        <Bell />
                        Thông báo
                    </TabsTrigger>
                    <TabsTrigger value="security">
                        <Shield />
                        Bảo mật
                    </TabsTrigger>
                    <TabsTrigger value="backup">
                        <Database />
                        Sao lưu
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-6">
                    <Section title="Thông tin trang" description="Hiện trên tiêu đề trình duyệt, kết quả tìm kiếm và email." footer={saveBar}>
                        <Field>
                            <FieldLabel htmlFor="siteName">Tên trang</FieldLabel>
                            <Input id="siteName" value={s.siteName} onChange={(e) => set('siteName', e.target.value)} />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="siteDescription">Mô tả</FieldLabel>
                            <Textarea id="siteDescription" value={s.siteDescription} onChange={(e) => set('siteDescription', e.target.value)} />
                            <FieldDescription>Khoảng 150 ký tự, dùng cho thẻ meta description.</FieldDescription>
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="supportEmail">Email hỗ trợ</FieldLabel>
                            <Input id="supportEmail" type="email" value={s.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
                        </Field>
                    </Section>

                    <Section title="Truy cập" footer={saveBar}>
                        <SettingRow id="maintenance" label="Chế độ bảo trì" description="Người dùng thường thấy trang bảo trì. Quản trị viên vẫn vào được.">
                            <Switch id="maintenance" checked={s.maintenance} onCheckedChange={(v) => set('maintenance', v)} />
                        </SettingRow>
                        <FieldSeparator />
                        <SettingRow id="allowSignup" label="Cho phép đăng ký mới">
                            <Switch id="allowSignup" checked={s.allowSignup} onCheckedChange={(v) => set('allowSignup', v)} />
                        </SettingRow>
                        <FieldSeparator />
                        <SettingRow id="requireActivation" label="Yêu cầu kích hoạt PRO để xem phim" description="Tài khoản chưa kích hoạt chỉ xem được trang chủ và trang giới thiệu.">
                            <Switch id="requireActivation" checked={s.requireActivation} onCheckedChange={(v) => set('requireActivation', v)} />
                        </SettingRow>
                    </Section>
                </TabsContent>

                <TabsContent value="sync" className="space-y-6">
                    {!s.cronEnabled && (
                        <AdminNotice tone="neutral" title="Các job định kỳ đang tắt">
                            Tương ứng biến môi trường ENABLE_CRON_JOBS=false. Đồng bộ phim và nhắc xem tiếp sẽ không tự chạy.
                        </AdminNotice>
                    )}
                    <Section title="Job định kỳ" description="Bật tắt toàn bộ cron và lịch đồng bộ phim từ KKPhim." footer={saveBar}>
                        <SettingRow id="cronEnabled" label="Bật cron job" description="Mỗi lần đồng bộ ghi DB và tải ảnh lên B2, tính vào băng thông của server.">
                            <Switch id="cronEnabled" checked={s.cronEnabled} onCheckedChange={(v) => set('cronEnabled', v)} />
                        </SettingRow>
                        <FieldSeparator />
                        <div className="grid gap-6 sm:grid-cols-2">
                            <Field>
                                <FieldLabel>Lịch đồng bộ phim</FieldLabel>
                                <Select items={SYNC_SCHEDULES} value={s.syncSchedule} onValueChange={(v) => v && set('syncSchedule', v)} disabled={!s.cronEnabled}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {SYNC_SCHEDULES.map((o) => (
                                            <SelectItem key={o.value} value={o.value}>
                                                {o.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="syncPages">Số trang quét mỗi lần</FieldLabel>
                                <Input id="syncPages" type="number" min={1} max={20} className="font-admin-mono" value={s.syncPages} onChange={(e) => set('syncPages', e.target.value)} disabled={!s.cronEnabled} />
                            </Field>
                        </div>
                        <SettingRow id="uploadImagesToB2" label="Tải poster và backdrop lên B2" description="Tắt để giữ link ảnh gốc và tiết kiệm băng thông.">
                            <Switch id="uploadImagesToB2" checked={s.uploadImagesToB2} onCheckedChange={(v) => set('uploadImagesToB2', v)} />
                        </SettingRow>
                    </Section>

                    <Section title="Nhắc xem tiếp" description="Gửi thông báo cho người bỏ dở phim từ 5 tới 10 ngày." footer={saveBar}>
                        <SettingRow id="reminderEnabled" label="Bật nhắc xem tiếp">
                            <Switch id="reminderEnabled" checked={s.reminderEnabled} onCheckedChange={(v) => set('reminderEnabled', v)} />
                        </SettingRow>
                        <Field className="max-w-xs">
                            <FieldLabel htmlFor="reminderHour">Giờ gửi (giờ Việt Nam)</FieldLabel>
                            <Input id="reminderHour" type="time" className="font-admin-mono" value={s.reminderHour} onChange={(e) => set('reminderHour', e.target.value)} disabled={!s.reminderEnabled} />
                        </Field>
                    </Section>
                </TabsContent>

                <TabsContent value="notifications" className="space-y-6">
                    <Section title="Kênh gửi" footer={saveBar}>
                        <SettingRow id="pushEnabled" label="Thông báo đẩy trên app" description="Qua Firebase Cloud Messaging.">
                            <Switch id="pushEnabled" checked={s.pushEnabled} onCheckedChange={(v) => set('pushEnabled', v)} />
                        </SettingRow>
                        <FieldSeparator />
                        <SettingRow id="newEpisodeAlerts" label="Báo tập mới" description="Gửi cho người đã bật chuông ở phim đó.">
                            <Switch id="newEpisodeAlerts" checked={s.newEpisodeAlerts} onCheckedChange={(v) => set('newEpisodeAlerts', v)} />
                        </SettingRow>
                        <FieldSeparator />
                        <SettingRow id="weeklyDigest" label="Bản tin phim mới hằng tuần" description="Email tổng hợp phim mới vào sáng thứ Hai.">
                            <Switch id="weeklyDigest" checked={s.weeklyDigest} onCheckedChange={(v) => set('weeklyDigest', v)} />
                        </SettingRow>
                    </Section>
                </TabsContent>

                <TabsContent value="security" className="space-y-6">
                    <Section title="Đăng nhập và phiên" footer={saveBar}>
                        <SettingRow id="recaptcha" label="reCAPTCHA khi đăng nhập và đăng ký">
                            <Switch id="recaptcha" checked={s.recaptcha} onCheckedChange={(v) => set('recaptcha', v)} />
                        </SettingRow>
                        <FieldSeparator />
                        <div className="grid gap-6 sm:grid-cols-2">
                            <Field>
                                <FieldLabel htmlFor="maxDevices">Số thiết bị tối đa mỗi tài khoản</FieldLabel>
                                <Input id="maxDevices" type="number" min={1} className="font-admin-mono" value={s.maxDevices} onChange={(e) => set('maxDevices', e.target.value)} />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="sessionDays">Giữ đăng nhập (ngày)</FieldLabel>
                                <Input id="sessionDays" type="number" min={1} className="font-admin-mono" value={s.sessionDays} onChange={(e) => set('sessionDays', e.target.value)} />
                                <FieldDescription>Áp dụng khi người dùng chọn “Ghi nhớ đăng nhập”.</FieldDescription>
                            </Field>
                        </div>
                    </Section>
                </TabsContent>

                <TabsContent value="backup" className="space-y-6">
                    <Section
                        title="Sao lưu DB sang Telegram"
                        description="pg_dump, nén gzip, chia nhỏ rồi gửi vào nhóm Telegram đã cấu hình."
                        footer={
                            <>
                                <Button variant="outline" disabled title="Mockup">
                                    <CloudUpload />
                                    Sao lưu ngay
                                </Button>
                                {saveBar}
                            </>
                        }
                    >
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                            <StatusLabel tone="positive">Lần gần nhất thành công</StatusLabel>
                            <span className="font-admin-mono tabular-nums text-ad-muted-foreground">Chủ nhật 07:00 · 123,5 MB · 3 phần</span>
                        </div>
                        <FieldSeparator />
                        <div className="grid gap-6 sm:grid-cols-2">
                            <Field>
                                <FieldLabel>Lịch sao lưu</FieldLabel>
                                <Select items={BACKUP_SCHEDULES} value={s.backupSchedule} onValueChange={(v) => v && set('backupSchedule', v)}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {BACKUP_SCHEDULES.map((o) => (
                                            <SelectItem key={o.value} value={o.value}>
                                                {o.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldDescription>Mỗi lần sao lưu tốn khoảng 125 MB băng thông ra ngoài.</FieldDescription>
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="backupChunkMb">Kích thước mỗi phần (MB)</FieldLabel>
                                <Input id="backupChunkMb" type="number" min={5} max={49} className="font-admin-mono" value={s.backupChunkMb} onChange={(e) => set('backupChunkMb', e.target.value)} />
                                <FieldDescription>Telegram giới hạn 50 MB mỗi file.</FieldDescription>
                            </Field>
                        </div>
                    </Section>
                </TabsContent>
            </Tabs>
        </div>
    );
}
