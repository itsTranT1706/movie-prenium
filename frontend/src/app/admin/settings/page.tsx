'use client';

import { useEffect, useState } from 'react';
import { Bell, CloudUpload, Database, Globe, Loader2, RefreshCw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api';
import { AdminNotice, AdminPageHeader, StatusLabel } from '@/features/admin/components/admin-ui';
import { settingsService, type AppSettings, type SettingsResponse } from '@/features/admin/settings/api/settings.service';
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

const BACKUP_SCHEDULES: { value: AppSettings['backupSchedule']; label: string }[] = [
    { value: 'off', label: 'Tắt' },
    { value: 'daily', label: 'Hằng ngày lúc 07:00' },
    { value: 'weekly', label: 'Hằng tuần, Chủ nhật 07:00' },
];

const BACKUP_STATUS = {
    SUCCESS: { tone: 'positive', label: 'Lần gần nhất thành công' },
    FAILED: { tone: 'negative', label: 'Lần gần nhất bị lỗi' },
    RUNNING: { tone: 'running', label: 'Đang sao lưu' },
} as const;

/** Same limits as UpdateSettingsDto in the backend. */
const LIMITS = { sessionDays: [1, 90], backupChunkMb: [5, 49] } as const;
type NumberKey = keyof typeof LIMITS;

const isValid = (key: NumberKey, value: number) => Number.isInteger(value) && value >= LIMITS[key][0] && value <= LIMITS[key][1];

export default function AdminSettingsPage() {
    const [saved, setSaved] = useState<SettingsResponse | null>(null);
    const [draft, setDraft] = useState<AppSettings | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [backingUp, setBackingUp] = useState(false);

    useEffect(() => {
        settingsService.getSettings().then((res) => {
            if (res.success && res.data) {
                setSaved(res.data);
                setDraft(res.data.settings);
            } else {
                setError(res.error || 'Lỗi kết nối server');
            }
        });
    }, []);

    if (!saved || !draft) {
        return (
            <div className="space-y-6">
                <AdminPageHeader title="Cài đặt" />
                {error ? (
                    <AdminNotice tone="negative" title="Không tải được cài đặt">
                        {error}
                    </AdminNotice>
                ) : (
                    <div className="flex items-center justify-center gap-2 py-24 text-sm text-ad-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Đang tải cài đặt
                    </div>
                )}
            </div>
        );
    }

    const { status } = saved;
    const changedKeys = (Object.keys(draft) as (keyof AppSettings)[]).filter((key) => draft[key] !== saved.settings[key]);
    const valid = (Object.keys(LIMITS) as NumberKey[]).every((key) => isValid(key, draft[key]));
    const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => setDraft({ ...draft, [key]: value });

    const syncSchedules: { value: AppSettings['movieSyncSchedule']; label: string }[] = [
        { value: 'env', label: `Theo server (${status.movieSyncCronEnv})` },
        { value: '15m', label: 'Mỗi 15 phút' },
        { value: '1h', label: 'Mỗi giờ' },
        { value: '6h', label: 'Mỗi 6 giờ' },
        { value: '1d', label: 'Mỗi ngày lúc 03:00' },
    ];

    const handleSave = async () => {
        setSaving(true);
        const res = await settingsService.updateSettings(Object.fromEntries(changedKeys.map((key) => [key, draft[key]])));
        setSaving(false);
        if (res.success && res.data) {
            setSaved(res.data);
            setDraft(res.data.settings);
            toast.success('Đã lưu cài đặt');
        } else {
            toast.error(res.error || 'Không lưu được cài đặt');
        }
    };

    const handleBackup = async () => {
        setBackingUp(true);
        const res = await apiClient.triggerBackupTelegram();
        setBackingUp(false);
        if (res.success) toast.success('Đã sao lưu và gửi sang Telegram');
        else toast.error('Sao lưu thất bại. Xem log server để biết chi tiết.');
        const latest = await settingsService.getSettings();
        // Only the status: the form may hold unsaved changes.
        if (latest.success && latest.data) setSaved(latest.data);
    };

    const numberField = (key: NumberKey, label: string, hint: string) => (
        <Field data-invalid={!isValid(key, draft[key])}>
            <FieldLabel htmlFor={key}>{label}</FieldLabel>
            <Input
                id={key}
                type="number"
                min={LIMITS[key][0]}
                max={LIMITS[key][1]}
                className="font-admin-mono"
                value={Number.isNaN(draft[key]) ? '' : draft[key]}
                onChange={(e) => set(key, e.target.valueAsNumber)}
                aria-invalid={!isValid(key, draft[key])}
            />
            <FieldDescription>
                {hint} Từ {LIMITS[key][0]} tới {LIMITS[key][1]}.
            </FieldDescription>
        </Field>
    );

    const toggle = (key: { [K in keyof AppSettings]: AppSettings[K] extends boolean ? K : never }[keyof AppSettings], label: string, description?: string) => (
        <SettingRow id={key} label={label} description={description}>
            <Switch id={key} checked={draft[key]} onCheckedChange={(v) => set(key, v)} />
        </SettingRow>
    );

    const saveBar = (
        <>
            <Button variant="ghost" disabled={changedKeys.length === 0 || saving} onClick={() => setDraft(saved.settings)}>
                Huỷ thay đổi
            </Button>
            <Button disabled={changedKeys.length === 0 || !valid || saving} onClick={handleSave}>
                {saving ? <Loader2 className="animate-spin" /> : <Save />}
                Lưu
            </Button>
        </>
    );

    const backup = status.lastBackup;

    return (
        <div className="space-y-6">
            <AdminPageHeader title="Cài đặt" description="Tài khoản, đồng bộ phim, thông báo và sao lưu. Thay đổi có hiệu lực trong vòng 30 giây." />

            <Tabs defaultValue="general" className="gap-6">
                <TabsList variant="line" className="w-full justify-start border-b *:data-[slot=tabs-trigger]:flex-none *:data-[slot=tabs-trigger]:px-3">
                    <TabsTrigger value="general">
                        <Globe />
                        Tài khoản
                    </TabsTrigger>
                    <TabsTrigger value="sync">
                        <RefreshCw />
                        Đồng bộ phim
                    </TabsTrigger>
                    <TabsTrigger value="notifications">
                        <Bell />
                        Thông báo
                    </TabsTrigger>
                    <TabsTrigger value="backup">
                        <Database />
                        Sao lưu
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-6">
                    <Section title="Đăng ký và đăng nhập" footer={saveBar}>
                        {toggle('allowSignup', 'Cho phép đăng ký mới', 'Khi tắt, người chưa có tài khoản không tạo được tài khoản. Người cũ vẫn đăng nhập bình thường.')}
                        <FieldSeparator />
                        <div className="max-w-xs">
                            {numberField('sessionDays', 'Giữ đăng nhập (ngày)', 'Áp dụng từ lần đăng nhập hoặc làm mới phiên kế tiếp.')}
                        </div>
                    </Section>
                </TabsContent>

                <TabsContent value="sync" className="space-y-6">
                    {!status.cronEnvEnabled && (
                        <AdminNotice tone="neutral" title="Đồng bộ tự động đang bị khoá ở server">
                            Biến môi trường ENABLE_CRON_JOBS khác true nên lịch bên dưới không chạy, dù công tắc đang bật. Nút “Quét phim ngay” ở trang Cron job vẫn dùng được.
                        </AdminNotice>
                    )}
                    <Section title="Đồng bộ phim từ KKPhim" footer={saveBar}>
                        {toggle('movieSyncEnabled', 'Tự động đồng bộ phim', 'Mỗi lần đồng bộ ghi DB và tải ảnh lên B2, tính vào băng thông của server.')}
                        <FieldSeparator />
                        <Field className="max-w-xs">
                            <FieldLabel htmlFor="movieSyncSchedule">Lịch chạy</FieldLabel>
                            <Select
                                items={syncSchedules}
                                value={draft.movieSyncSchedule}
                                onValueChange={(v) => v && set('movieSyncSchedule', v)}
                                disabled={!draft.movieSyncEnabled}
                            >
                                <SelectTrigger id="movieSyncSchedule" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {syncSchedules.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                            {o.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldDescription>Giờ Việt Nam, trừ lựa chọn “Theo server”.</FieldDescription>
                        </Field>
                    </Section>
                </TabsContent>

                <TabsContent value="notifications" className="space-y-6">
                    {!status.pushConfigured && (
                        <AdminNotice tone="neutral" title="Chưa cấu hình Firebase">
                            Server thiếu FIREBASE_SERVICE_ACCOUNT nên không gửi được thông báo đẩy. Thông báo trong ứng dụng vẫn hoạt động.
                        </AdminNotice>
                    )}
                    <Section title="Thông báo" footer={saveBar}>
                        {toggle('pushEnabled', 'Thông báo đẩy trên app', 'Qua Firebase Cloud Messaging. Khi tắt, thông báo chỉ hiện trong ứng dụng.')}
                        <FieldSeparator />
                        {toggle('newEpisodeAlerts', 'Báo tập mới', 'Gửi cho người đã bật chuông và người đang xem dở phim đó.')}
                        <FieldSeparator />
                        {toggle('watchReminderEnabled', 'Nhắc xem tiếp', 'Gửi cho người bỏ dở phim từ 5 tới 10 ngày.')}
                    </Section>
                </TabsContent>

                <TabsContent value="backup" className="space-y-6">
                    {!status.telegramConfigured && (
                        <AdminNotice tone="neutral" title="Chưa cấu hình đủ để sao lưu">
                            Server cần đủ TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID và BACKUP_ENCRYPTION_KEY mới sao lưu được.
                        </AdminNotice>
                    )}
                    <Section
                        title="Sao lưu DB sang Telegram"
                        description="pg_dump, nén gzip, mã hoá, chia nhỏ rồi gửi vào nhóm Telegram đã cấu hình."
                        footer={
                            <>
                                <Button variant="outline" onClick={handleBackup} disabled={backingUp || !status.telegramConfigured}>
                                    {backingUp ? <Loader2 className="animate-spin" /> : <CloudUpload />}
                                    {backingUp ? 'Đang sao lưu' : 'Sao lưu ngay'}
                                </Button>
                                {saveBar}
                            </>
                        }
                    >
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                            {backup ? (
                                <>
                                    <StatusLabel tone={BACKUP_STATUS[backup.status].tone}>{BACKUP_STATUS[backup.status].label}</StatusLabel>
                                    <span className="font-admin-mono tabular-nums text-ad-muted-foreground">
                                        {new Date(backup.startedAt).toLocaleString('vi-VN')}
                                    </span>
                                </>
                            ) : (
                                <StatusLabel tone="neutral">Chưa ghi nhận lần sao lưu nào</StatusLabel>
                            )}
                        </div>
                        <FieldSeparator />
                        <div className="grid gap-6 sm:grid-cols-2">
                            <Field>
                                <FieldLabel htmlFor="backupSchedule">Lịch sao lưu</FieldLabel>
                                <Select items={BACKUP_SCHEDULES} value={draft.backupSchedule} onValueChange={(v) => v && set('backupSchedule', v)}>
                                    <SelectTrigger id="backupSchedule" className="w-full">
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
                                <FieldDescription>Giờ Việt Nam. Mỗi lần sao lưu tốn băng thông ra ngoài bằng cỡ file nén.</FieldDescription>
                            </Field>
                            {numberField('backupChunkMb', 'Kích thước mỗi phần (MB)', 'Telegram giới hạn 50 MB mỗi file.')}
                        </div>
                    </Section>
                </TabsContent>
            </Tabs>
        </div>
    );
}
