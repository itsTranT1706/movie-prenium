'use client';

import { useState, useEffect, createContext, useContext, ReactNode, useRef } from 'react';
import { authService } from '@/features/auth/api/auth.service';
import { User } from '@/types';

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
    register: (email: string, password: string, name?: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
    isActivated: boolean;
    checkActivationStatus: (role?: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isActivated, setIsActivated] = useState<boolean>(() => {
        if (typeof document !== 'undefined') {
            const cookieMatch = document.cookie.split('; ').find(row => row.startsWith('is_activated='));
            return cookieMatch ? cookieMatch.split('=')[1] === 'true' : false;
        }
        return false;
    });

    const initialized = useRef(false);

    const checkActivationStatus = async (role?: string): Promise<boolean> => {
        try {
            const res = await authService.request<User>('/auth/me');

            // Handle network drops and offline states: keep current status to avoid false downgrades
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            const isNetworkError = !res.success && (res.error === 'Network error' || res.error?.includes('Failed to fetch'));

            if (isOffline || isNetworkError) {
                console.warn('📡 [AuthProvider] Network drop detected. Retaining current activation cookie status.');
                const currentCookie = typeof document !== 'undefined'
                    ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
                    : null;
                return currentCookie === 'true';
            }

            let isOk = false;
            if (res.success && res.data) {
                setUser(res.data);
                isOk = !!(res.data.isActivated || res.data.tier === 'PRO' || res.data.role === 'ADMIN');
            } else if (role === 'ADMIN') {
                isOk = true;
            }
            setIsActivated(isOk);

            // Read cookie value
            const currentCookie = typeof document !== 'undefined'
                ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
                : null;
            
            const activeStr = String(isOk);
            if (currentCookie !== activeStr) {
                document.cookie = `is_activated=${activeStr}; path=/; max-age=31536000`;
                if (typeof window !== 'undefined' && window.location.pathname === '/') {
                    window.location.reload();
                }
            }

            return isOk;
        } catch (error) {
            console.error('❌ Error checking activation status:', error);
            if (typeof navigator !== 'undefined' && !navigator.onLine) {
                const currentCookie = typeof document !== 'undefined'
                    ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
                    : null;
                return currentCookie === 'true';
            }

            let isOk = false;
            if (role === 'ADMIN' || (user && user.role === 'ADMIN')) {
                isOk = true;
            } else if (user) {
                isOk = !!(user.isActivated || user.tier === 'PRO');
            }
            setIsActivated(isOk);

            const currentCookie = typeof document !== 'undefined'
                ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
                : null;
            
            const activeStr = String(isOk);
            if (currentCookie !== activeStr) {
                document.cookie = `is_activated=${activeStr}; path=/; max-age=31536000`;
                if (typeof window !== 'undefined' && window.location.pathname === '/') {
                    window.location.reload();
                }
            }

            return isOk;
        }
    };

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const initSession = async () => {
            const token = authService.getAccessToken();
            let currentUser = null;

            if (token) {
                try {
                    const response = await authService.request<User>('/auth/me');
                    if (response.success && response.data) {
                        currentUser = response.data;
                        setUser(currentUser);
                    }
                } catch {
                    // Fail token
                }
            } else {
                // Try refresh cookie
                currentUser = await tryRefresh();
            }

            if (currentUser) {
                const currentCookie = typeof document !== 'undefined'
                    ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
                    : null;
                
                const activeState = !!(currentUser.isActivated || currentUser.tier === 'PRO' || currentUser.role === 'ADMIN');
                setIsActivated(activeState);
                
                const activeStr = String(activeState);
                if (currentCookie !== activeStr) {
                    document.cookie = `is_activated=${activeStr}; path=/; max-age=31536000`;
                    if (typeof window !== 'undefined' && window.location.pathname === '/') {
                        window.location.reload();
                    }
                }
            } else {
                setIsActivated(false);
                const currentCookie = typeof document !== 'undefined'
                    ? document.cookie.split('; ').find(row => row.startsWith('is_activated='))?.split('=')[1]
                    : null;
                if (currentCookie === 'true') {
                    document.cookie = "is_activated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                    if (typeof window !== 'undefined' && window.location.pathname === '/') {
                        window.location.reload();
                    }
                }
            }
            setIsLoading(false);
        };

        initSession();
    }, []);

    useEffect(() => {
        const handleUnauthorized = () => {
            console.warn('🔑 [AuthProvider] Session expired event received. Logging out...');
            setUser(null);
            setIsActivated(false);
            authService.clearAccessToken();
            document.cookie = "is_activated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
            if (typeof window !== 'undefined') {
                window.location.href = '/';
            }
        };

        window.addEventListener('api-unauthorized', handleUnauthorized);
        return () => {
            window.removeEventListener('api-unauthorized', handleUnauthorized);
        };
    }, []);

    const tryRefresh = async (): Promise<User | null> => {
        try {
            const refreshResponse = await authService.refresh();
            if (refreshResponse.success && refreshResponse.data?.accessToken) {
                authService.setAccessToken(refreshResponse.data.accessToken);
                const meResponse = await authService.request<User>('/auth/me');
                if (meResponse.success && meResponse.data) {
                    setUser(meResponse.data);
                    return meResponse.data;
                }
            }
        } catch {
            // fail
        }
        return null;
    };

    const login = async (email: string, password: string, rememberMe?: boolean): Promise<{ success: boolean; error?: string }> => {
        try {
            const response = await authService.login(email, password, rememberMe);
            if (response.success && response.data) {
                authService.setRememberMe(!!rememberMe);
                authService.setAccessToken(response.data.accessToken);
                setUser(response.data.user);
                // Trigger check premium immediately on login
                await checkActivationStatus(response.data.user.role);
                return { success: true };
            }
            return { success: false, error: response.error || 'Đăng nhập thất bại' };
        } catch {
            return { success: false, error: 'Lỗi mạng' };
        }
    };

    const register = async (email: string, password: string, name?: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const response = await authService.register(email, password, name);
            if (response.success && response.data) {
                authService.setRememberMe(true);
                authService.setAccessToken(response.data.accessToken);
                setUser(response.data.user);
                setIsActivated(false); // New registered users are always free
                document.cookie = "is_activated=false; path=/; max-age=31536000";
                return { success: true };
            }
            return { success: false, error: response.error || 'Đăng ký thất bại' };
        } catch {
            return { success: false, error: 'Lỗi mạng' };
        }
    };

    const logout = async () => {
        try {
            await authService.logout();
        } catch { /* ignore */ }
        authService.clearAccessToken();
        setUser(null);
        setIsActivated(false);
        document.cookie = "is_activated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        if (typeof window !== 'undefined') {
            window.location.href = '/';
        }
    };

    const refreshUser = async () => {
        try {
            const response = await authService.request<User>('/auth/me');
            if (response.success && response.data) {
                setUser({ ...response.data });
                await checkActivationStatus(response.data.role);
            }
        } catch (error) {
            console.error('❌ Failed to refresh user:', error);
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            isLoading,
            isAuthenticated: !!user,
            login,
            register,
            logout,
            refreshUser,
            isActivated,
            checkActivationStatus
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
