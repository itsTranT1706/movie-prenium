// Import all services from features
import { AuthService, authService } from '@/features/auth';
import { MovieService, movieService, FavoriteService, favoriteService, WatchHistoryService, watchHistoryService, WatchlistService, watchlistService } from '@/features/movies/api';
import { UserService, userService } from '@/features/profile/api';
import { CommentService, commentService } from '@/features/comments/api';
import { StreamingService, streamingService } from '@/features/watch/api';
import { watchTogetherService } from '@/features/watch-together/api/watch-together.service';
import RecommendationService, { recommendationService } from '@/features/movies/api/recommendation.service';
import { NotificationService, notificationService } from '@/features/notification';
import { skipIntroService } from '@/features/skip-intro/api';

// ---------------------------------------------------------------------------
// Shared token management across all service instances
// ---------------------------------------------------------------------------
const setAccessToken = (token: string | null) => {
    authService.setAccessToken(token);
    movieService.setAccessToken(token);
    favoriteService.setAccessToken(token);
    watchlistService.setAccessToken(token);
    recommendationService.setAccessToken(token);
    streamingService.setAccessToken(token);
    userService.setAccessToken(token);
    watchHistoryService.setAccessToken(token);
    commentService.setAccessToken(token);
    watchTogetherService.setAccessToken(token);
    notificationService.setAccessToken(token);
    skipIntroService.setAccessToken(token);
};

const getAccessToken = () => authService.getAccessToken();
const clearAccessToken = () => setAccessToken(null);

// Backward-compat aliases
const setToken = setAccessToken;
const getToken = getAccessToken;

// Define unified API client
export const apiClient = {
    // Token management (new API)
    setAccessToken,
    getAccessToken,
    clearAccessToken,
    setRememberMe: (value: boolean) => authService.setRememberMe(value),

    // Token management (deprecated — kept for backward compat)
    setToken,
    getToken,

    // Generic request (needed by use-auth.tsx for /auth/me)
    request: authService.request.bind(authService),

    // Refresh / Logout (auth via cookie)
    refresh: authService.refresh.bind(authService),
    logout: authService.logout.bind(authService),

    // Auth endpoints
    login: authService.login.bind(authService),
    register: authService.register.bind(authService),

    // Generic GET
    get: movieService.get.bind(movieService),

    // Movies
    searchMovies: movieService.searchMovies.bind(movieService),

    searchUnified: movieService.searchUnified.bind(movieService),
    searchSemantic: movieService.searchSemantic.bind(movieService),
    getPopularMovies: movieService.getPopularMovies.bind(movieService),
    getCinemaMovies: movieService.getCinemaMovies.bind(movieService),
    getMovieStreams: movieService.getMovieStreams.bind(movieService),
    getMoviesByGenre: movieService.getMoviesByGenre.bind(movieService),
    getMoviesByCountry: movieService.getMoviesByCountry.bind(movieService),
    getMoviesByType: movieService.getMoviesByType.bind(movieService),
    getTrendingMovies: movieService.getTrendingMovies.bind(movieService),
    getUpcomingMovies: movieService.getUpcomingMovies.bind(movieService),
    getMovieDetails: movieService.getMovieDetails.bind(movieService),
    filterMovies: movieService.filterMovies.bind(movieService),

    // Favorites
    getFavorites: favoriteService.getFavorites.bind(favoriteService),
    addFavorite: favoriteService.addFavorite.bind(favoriteService),
    removeFavorite: favoriteService.removeFavorite.bind(favoriteService),
    toggleEpisodeNotification: favoriteService.toggleEpisodeNotification.bind(favoriteService),
    toggleAvailabilityNotification: favoriteService.toggleAvailabilityNotification.bind(favoriteService),

    // Recommendations
    getRecommendations: recommendationService.getRecommendations.bind(recommendationService),

    // Streaming
    getStream: streamingService.getStream.bind(streamingService),

    // Users
    getUser: userService.getUser.bind(userService),
    updateProfile: userService.updateProfile.bind(userService),
    changePassword: userService.changePassword.bind(userService),
    getAllUsersForAdmin: userService.getAllUsersForAdmin.bind(userService),
    updateUserTierForAdmin: userService.updateUserTierForAdmin.bind(userService),

    // Watch History
    addWatchHistory: (movieId: string, episodeNumber?: number, movieData?: any, serverName?: string, serverDisplayName?: string) =>
        watchHistoryService.addWatchHistory(movieId, episodeNumber, movieData, serverName, serverDisplayName),
    updateProgress: (payload: {
        movieId: string;
        episodeNumber?: number;
        watchedTime: number;
        duration: number;
        serverName?: string;
        serverDisplayName?: string;
        flush?: boolean;
    }) => watchHistoryService.updateProgress(payload),
    getContinueWatching: watchHistoryService.getContinueWatching.bind(watchHistoryService),
    getWatchHistory: watchHistoryService.getHistory.bind(watchHistoryService),
    removeWatchHistory: watchHistoryService.removeWatchHistory.bind(watchHistoryService),

    // Comments
    createComment: commentService.createComment.bind(commentService),
    createReply: commentService.createReply.bind(commentService),
    getMovieComments: commentService.getMovieComments.bind(commentService),
    getCommentCount: commentService.getCommentCount.bind(commentService),
    updateComment: commentService.updateComment.bind(commentService),
    deleteComment: commentService.deleteComment.bind(commentService),
    voteComment: commentService.voteComment.bind(commentService),

    // Watch Together
    createRoom: watchTogetherService.createRoom.bind(watchTogetherService),
    getRoom: watchTogetherService.getRoom.bind(watchTogetherService),
    getMyRooms: watchTogetherService.getMyRooms.bind(watchTogetherService),
    getRoomByCode: watchTogetherService.getRoomByCode.bind(watchTogetherService),
    deleteRoom: watchTogetherService.deleteRoom.bind(watchTogetherService),

    // Images
    uploadImage: async (file: File, folder?: string) => {
        const formData = new FormData();
        formData.append('image', file);
        if (folder) {
            formData.append('folder', folder);
        }
        return authService.request<any>('/images/upload', {
            method: 'POST',
            body: formData,
            // Don't set Content-Type header, browser will set it with boundary
            headers: {}, 
        });
    },

    // Notifications
    getNotifications: notificationService.getNotifications.bind(notificationService),
    getNotificationUnreadCount: notificationService.getUnreadCount.bind(notificationService),
    markNotificationAsRead: notificationService.markAsRead.bind(notificationService),
    markAllNotificationsAsRead: notificationService.markAllAsRead.bind(notificationService),

    // Watchlists
    getWatchlists: watchlistService.getWatchlists.bind(watchlistService),
    createWatchlist: watchlistService.createWatchlist.bind(watchlistService),
    updateWatchlist: watchlistService.updateWatchlist.bind(watchlistService),
    deleteWatchlist: watchlistService.deleteWatchlist.bind(watchlistService),
    getWatchlistDetails: watchlistService.getWatchlistDetails.bind(watchlistService),
    getPublicWatchlist: watchlistService.getPublicWatchlist.bind(watchlistService),
    getWatchlistsContainingMovie: watchlistService.getWatchlistsContainingMovie.bind(watchlistService),
    addMovieToWatchlist: watchlistService.addMovieToWatchlist.bind(watchlistService),
    removeMovieFromWatchlist: watchlistService.removeMovieFromWatchlist.bind(watchlistService),

    // Reports
    createReport: async (payload: { movieId: string; episodeId?: string; reason: string; details?: string }) => {
        return authService.request<any>('/reports', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
    getAdminReports: async (skip: number = 0, take: number = 10) => {
        return authService.request<any>(`/reports?skip=${skip}&take=${take}`, {
            method: 'GET',
        });
    },
    updateReportStatus: async (id: string, status: string) => {
        return authService.request<any>(`/reports/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    },
    // Backup
    triggerBackupTelegram: async () => {
        return authService.request<any>('/backup/telegram', {
            method: 'POST',
        });
    },
    // Dashboard
    getAdminOverviewStats: async () => {
        return authService.request<any>('/dashboard/overview', {
            method: 'GET',
        });
    },
};

// Export as default for convenience
export default apiClient;

// Re-export services
export {
    AuthService,
    MovieService,
    FavoriteService,
    RecommendationService,
    StreamingService,
    UserService,
    CommentService,
    NotificationService,
    WatchlistService,
};
