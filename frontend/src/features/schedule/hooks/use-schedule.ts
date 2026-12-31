import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { favoriteService } from '@/features/movies/api/favorite.service';
import { scheduleService, type ReleaseSchedule, type ScheduledRelease } from '../api/schedule.service';

const KEY = 'release-schedule';

export function useSchedule(from: string, to: string) {
    const { isAuthenticated } = useAuth();
    return useQuery({
        queryKey: [KEY, from, to],
        queryFn: () => scheduleService.getSchedule(from, to),
        enabled: isAuthenticated,
        staleTime: 5 * 60_000,
        placeholderData: keepPreviousData,
    });
}

/** Changes releases on screen at once; the server's answer replaces them. */
function useReleaseMutation(save: (release: ScheduledRelease) => Promise<unknown>, change: (item: ScheduledRelease, release: ScheduledRelease) => ScheduledRelease, done: (release: ScheduledRelease) => string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: save,
        onMutate: async (release: ScheduledRelease) => {
            await queryClient.cancelQueries({ queryKey: [KEY] });
            const before = queryClient.getQueriesData<ReleaseSchedule>({ queryKey: [KEY] });
            queryClient.setQueriesData<ReleaseSchedule>({ queryKey: [KEY] }, (schedule) =>
                schedule && { ...schedule, items: schedule.items.map((item) => change(item, release)) });
            return { before };
        },
        onSuccess: (_, release) => toast.success(done(release)),
        onError: (error: Error, _release, context) => {
            context?.before.forEach(([key, schedule]) => queryClient.setQueryData(key, schedule));
            toast.error(error.message);
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
    });
}

/** Turns the reminder of a title on or off, for all its episodes. */
export const useToggleReminder = () => useReleaseMutation(
    (release) => scheduleService.setReminder(release.titleKey, !release.isReminded),
    (item, release) => (item.titleKey === release.titleKey ? { ...item, isReminded: !release.isReminded } : item),
    (release) => (release.isReminded ? `Đã tắt nhắc "${release.title}"` : `Sẽ nhắc bạn khi "${release.title}" phát hành`),
);

/** Only for a release whose movie is in the catalog. */
export const useToggleFavorite = () => useReleaseMutation(
    async ({ movie }) => movie && (movie.isFavorite ? favoriteService.removeFavorite(movie.id) : favoriteService.addFavorite(movie.id)),
    (item, { movie }) => (movie && item.movie?.id === movie.id ? { ...item, movie: { ...item.movie, isFavorite: !movie.isFavorite } } : item),
    ({ title, movie }) => (movie?.isFavorite ? `Đã bỏ "${title}" khỏi yêu thích` : `Đã thêm "${title}" vào yêu thích`),
);
