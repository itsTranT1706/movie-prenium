'use client';

import { useState, useEffect, createContext, useContext, ReactNode, useRef } from 'react';
import { apiClient } from '@/shared/lib/api';
import { User } from '@/types';

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
    register: (email: string, password: string, name?: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        // On mount, try to restore session via the /auth/me endpoint
        // The access token is fetched from memory / localStorage fallback
        const initSession = async () => {
            const token = apiClient.getAccessToken();
            if (token) {
                try {
                    const response = await apiClient.request<User>('/auth/me');
                    if (response.success && response.data) {
                        setUser(response.data);
                    }
                } catch {
                    // API client automatically attempts refresh, if it still fails then session is dead.
                }
            } else {
                // No access token in memory → silently try refresh via cookie
                await tryRefresh();
            }
            setIsLoading(false);
        };

        initSession();
    }, []);

    const tryRefresh = async () => {
        try {
            const refreshResponse = await apiClient.refresh();
            if (refreshResponse.success && refreshResponse.data?.accessToken) {
                apiClient.setAccessToken(refreshResponse.data.accessToken);
                const meResponse = await apiClient.request<User>('/auth/me');
                if (meResponse.success && meResponse.data) {
                    setUser(meResponse.data);
                }
            }
        } catch {
            // No valid refresh token — user is logged out, that's fine
        }
    };

    const login = async (email: string, password: string, rememberMe?: boolean): Promise<{ success: boolean; error?: string }> => {
        try {
            const response = await apiClient.login(email, password, rememberMe);
            if (response.success && response.data) {
                apiClient.setRememberMe(!!rememberMe);
                apiClient.setAccessToken(response.data.accessToken);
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
            const response = await apiClient.register(email, password, name);
            if (response.success && response.data) {
                apiClient.setAccessToken(response.data.accessToken);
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
            await apiClient.logout();
        } catch { /* ignore */ }
        apiClient.clearAccessToken();
        setUser(null);
    };

    const refreshUser = async () => {
        try {
            const response = await apiClient.request<User>('/auth/me');
            if (response.success && response.data) {
                setUser({ ...response.data });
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
            refreshUser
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
