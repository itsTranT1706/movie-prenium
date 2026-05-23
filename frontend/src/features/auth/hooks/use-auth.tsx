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
    isPremium: boolean;
    checkPremiumStatus: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children, initialIsPremium = false }: { children: ReactNode; initialIsPremium?: boolean }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isPremium, setIsPremium] = useState(initialIsPremium);

    const initialized = useRef(false);

    const checkPremiumStatus = async (role?: string): Promise<boolean> => {
        try {
            const res = await apiClient.request<any[]>('/top-banners');
            let premium = !!(res.success && res.data);
            if (role === 'ADMIN') {
                premium = true;
            }
            setIsPremium(premium);

            // Read cookie value
            const currentCookie = typeof document !== 'undefined'
                ? document.cookie.split('; ').find(row => row.startsWith('is_premium='))?.split('=')[1]
                : null;
            
            const premiumStr = String(premium);
            if (currentCookie !== premiumStr) {
                document.cookie = `is_premium=${premiumStr}; path=/; max-age=31536000`;
                if (typeof window !== 'undefined' && window.location.pathname === '/') {
                    window.location.reload();
                }
            }

            return premium;
        } catch {
            let premium = false;
            if (role === 'ADMIN') {
                premium = true;
            }
            setIsPremium(premium);

            const currentCookie = typeof document !== 'undefined'
                ? document.cookie.split('; ').find(row => row.startsWith('is_premium='))?.split('=')[1]
                : null;
            
            const premiumStr = String(premium);
            if (currentCookie !== premiumStr) {
                document.cookie = `is_premium=${premiumStr}; path=/; max-age=31536000`;
                if (typeof window !== 'undefined' && window.location.pathname === '/') {
                    window.location.reload();
                }
            }

            return premium;
        }
    };

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const initSession = async () => {
            const token = apiClient.getAccessToken();
            let currentUser = null;

            if (token) {
                try {
                    const response = await apiClient.request<User>('/auth/me');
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
                    ? document.cookie.split('; ').find(row => row.startsWith('is_premium='))?.split('=')[1]
                    : null;
                
                if (currentCookie === null) {
                    await checkPremiumStatus(currentUser.role);
                } else {
                    setIsPremium(currentCookie === 'true');
                }
            } else {
                setIsPremium(false);
                const currentCookie = typeof document !== 'undefined'
                    ? document.cookie.split('; ').find(row => row.startsWith('is_premium='))?.split('=')[1]
                    : null;
                if (currentCookie === 'true') {
                    document.cookie = "is_premium=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                    if (typeof window !== 'undefined' && window.location.pathname === '/') {
                        window.location.reload();
                    }
                }
            }
            setIsLoading(false);
        };

        initSession();
    }, []);

    const tryRefresh = async (): Promise<User | null> => {
        try {
            const refreshResponse = await apiClient.refresh();
            if (refreshResponse.success && refreshResponse.data?.accessToken) {
                apiClient.setAccessToken(refreshResponse.data.accessToken);
                const meResponse = await apiClient.request<User>('/auth/me');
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
            const response = await apiClient.login(email, password, rememberMe);
            if (response.success && response.data) {
                apiClient.setRememberMe(!!rememberMe);
                apiClient.setAccessToken(response.data.accessToken);
                setUser(response.data.user);
                // Trigger check premium immediately on login
                await checkPremiumStatus(response.data.user.role);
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
                setIsPremium(false); // New registered users are always free
                document.cookie = "is_premium=false; path=/; max-age=31536000";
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
        setIsPremium(false);
        document.cookie = "is_premium=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        if (typeof window !== 'undefined') {
            window.location.href = '/';
        }
    };

    const refreshUser = async () => {
        try {
            const response = await apiClient.request<User>('/auth/me');
            if (response.success && response.data) {
                setUser({ ...response.data });
                await checkPremiumStatus(response.data.role);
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
            isPremium,
            checkPremiumStatus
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
