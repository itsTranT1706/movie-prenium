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
    /** Premium access exactly as the backend computed it (`user.isActivated`); nothing stored in the browser counts. */
    isActivated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const initSession = async () => {
            const token = authService.getAccessToken();

            if (token) {
                try {
                    const response = await authService.request<User>('/auth/me');
                    if (response.success && response.data) setUser(response.data);
                } catch {
                    // Fail token
                }
            } else {
                // Try refresh cookie
                await tryRefresh();
            }
            setIsLoading(false);
        };

        initSession();
    }, []);

    useEffect(() => {
        const handleUnauthorized = () => {
            console.warn('🔑 [AuthProvider] Session expired event received. Logging out...');
            setUser(null);
            authService.clearAccessToken();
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
                // The login response already carries isActivated from the backend; no second /auth/me needed.
                setUser(response.data.user);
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
        if (typeof window !== 'undefined') {
            window.location.href = '/';
        }
    };

    const refreshUser = async () => {
        try {
            const response = await authService.request<User>('/auth/me');
            // A failed or offline request keeps the current user rather than downgrading on a network blip.
            if (response.success && response.data) setUser({ ...response.data });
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
            isActivated: !!user?.isActivated,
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
