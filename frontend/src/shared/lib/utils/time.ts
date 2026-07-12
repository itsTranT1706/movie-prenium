export const getRelativeTimeVN = (dateString: string) => {
    try {
        const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto', style: 'short' });
        const date = new Date(dateString);
        const now = new Date();
        const diffInMs = date.getTime() - now.getTime();
        const diffInSecs = Math.round(diffInMs / 1000);
        const diffInMins = Math.round(diffInSecs / 60);
        const diffInHours = Math.round(diffInMins / 60);
        const diffInDays = Math.round(diffInHours / 24);

        if (Math.abs(diffInMins) < 1) return 'vừa xong';
        if (Math.abs(diffInMins) < 60) return rtf.format(diffInMins, 'minute');
        if (Math.abs(diffInHours) < 24) return rtf.format(diffInHours, 'hour');
        return rtf.format(diffInDays, 'day');
    } catch {
        return '';
    }
};
