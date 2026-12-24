interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    /** HTTP status of a failed request; missing when the server could not be reached. */
    status?: number;
    /** Machine-readable reason of a failed request, e.g. MOVIE_EXISTS. */
    code?: string;
    /** Whole body of a failed request. */
    body?: any;
    pagination?: {
        total: number;
        page: number;
        totalPages: number;
        limit: number;
    };
}

const ACCESS_TOKEN_KEY = 'access_token';
const REMEMBER_ME_KEY = 'remember_me';

// Global refresh promise shared across all instance services (movieService, commentService, etc.)
let globalRefreshPromise: Promise<boolean> | null = null;

class BaseApiClient {
    protected baseUrl: string;
    // Access token lives in memory (primary) + storage (persistent)
    private accessToken: string | null = null;
    private rememberMe: boolean = false;

    constructor(baseUrl?: string) {
        // Server-side: must use absolute URL (internal backend URL)
        // Client-side: use empty string to make it a relative URL, routing through Next.js Rewrite
        const isServer = typeof window === 'undefined';
        const API_BASE_URL = isServer 
            ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001')
            : '';
        const BASE_URL = API_BASE_URL.includes('/api/v1') ? API_BASE_URL : `${API_BASE_URL}/api/v1`;
        this.baseUrl = baseUrl || BASE_URL;

        // Restore from storage on init
        if (typeof window !== 'undefined') {
            this.rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';
            this.accessToken = this.getStorage().getItem(ACCESS_TOKEN_KEY);
        }
    }

    private getStorage(): Storage {
        if (typeof window === 'undefined') return { getItem: () => null, setItem: () => {}, removeItem: () => {} } as any;
        // Dynamically check rememberMe status from localStorage to sync storage type across all service instances
        const isRememberMe = localStorage.getItem(REMEMBER_ME_KEY) === 'true';
        return isRememberMe ? localStorage : sessionStorage;
    }

    setRememberMe(value: boolean) {
        this.rememberMe = value;
        if (typeof window !== 'undefined') {
            localStorage.setItem(REMEMBER_ME_KEY, String(value));
        }
    }

    setAccessToken(token: string | null) {
        this.accessToken = token;
        if (typeof window !== 'undefined') {
            if (token) {
                const currentStorage = this.getStorage();
                const otherStorage = currentStorage === localStorage ? sessionStorage : localStorage;
                
                // Clear token from the other storage to prevent duplicate/stale tokens
                otherStorage.removeItem(ACCESS_TOKEN_KEY);
                currentStorage.setItem(ACCESS_TOKEN_KEY, token);
            } else {
                sessionStorage.removeItem(ACCESS_TOKEN_KEY);
                localStorage.removeItem(ACCESS_TOKEN_KEY);
            }
            // Notify other components/tabs that the token has been updated
            window.dispatchEvent(new CustomEvent('auth-token-changed', { detail: token }));
        }
    }

    clearAccessToken() {
        this.setAccessToken(null);
    }

    getAccessToken(): string | null {
        if (typeof window !== 'undefined') {
            // Always read the latest token from storage to keep all service instances synchronized
            this.accessToken = this.getStorage().getItem(ACCESS_TOKEN_KEY);
        }
        return this.accessToken;
    }

    /**
     * @deprecated Use getAccessToken()/setAccessToken() instead
     */
    setToken(token: string | null) { this.setAccessToken(token); }
    getToken(): string | null { return this.getAccessToken(); }

    async request<T>(
        endpoint: string,
        options: RequestInit = {},
        retry = true,
    ): Promise<ApiResponse<T>> {
        const url = `${this.baseUrl}${endpoint}`;
        const token = this.getAccessToken();

        const headers: Record<string, string> = {
            ...(options.headers as Record<string, string>),
        };

        // Only add JSON content-type if not sending FormData
        if (!(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers,
                credentials: 'include', // Send cookies (refresh token)
            });

            if (response.status === 401) {
                if (retry) {
                    // Try to refresh and retry once
                    const refreshed = await this.performRefresh();
                    if (refreshed) {
                        return this.request<T>(endpoint, options, false);
                    }
                }

                // Session expired: dispatch unauthorized event for React AuthProvider
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('api-unauthorized'));
                }
                return { success: false, status: 401, error: 'Session expired. Please log in again.' };
            }

            const data = await response.json();

            if (!response.ok) {
                return {
                    success: false,
                    status: response.status,
                    code: data.code,
                    body: data,
                    error: data.error || data.message || 'Request failed',
                };
            }

            return data;
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Network error',
            };
        }
    }

    /** Performs token refresh — deduplicates concurrent calls */
    private async performRefresh(): Promise<boolean> {
        if (globalRefreshPromise) {
            return globalRefreshPromise;
        }

        globalRefreshPromise = (async () => {
            try {
                // Before requesting a new one, check if another tab/instance already refreshed it
                if (typeof window !== 'undefined') {
                    const latestToken = this.getStorage().getItem(ACCESS_TOKEN_KEY);
                    // Only "inherit" the token if it's actually different from what we already tried
                    if (latestToken && latestToken !== this.accessToken) {
                        console.log('✨ [BaseApiClient] Inherited fresh token from another instance/tab');
                        this.accessToken = latestToken;
                        return true;
                    }
                }

                const response = await fetch(`${this.baseUrl}/auth/refresh`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                });

                if (response.ok) {
                    const data = await response.json();
                    if (data.success && data.data?.accessToken) {
                        this.setAccessToken(data.data.accessToken);
                        return true;
                    }
                    
                    // Specific check: if it's a "concurrent refresh rejected" error, 
                    // we retry once after a short delay so the browser can pick up 
                    // the new cookie set by the other tab.
                    if (data.error?.toLowerCase().includes('concurrent')) {
                        console.warn('🔄 [BaseApiClient] Concurrent refresh detected. Retrying in 1s...');
                        await new Promise(resolve => setTimeout(resolve, 1000));
                        
                        // Retry the refresh request with the new cookie
                        const retryResponse = await fetch(`${this.baseUrl}/auth/refresh`, {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                        });

                        if (retryResponse.ok) {
                            const retryData = await retryResponse.json();
                            if (retryData.success && retryData.data?.accessToken) {
                                this.setAccessToken(retryData.data.accessToken);
                                return true;
                            }
                        }
                        return false; 
                    }
                }
                
                // Real failure (expired refresh token, revoked, etc)
                this.clearAccessToken();
                return false;
            } catch {
                this.clearAccessToken();
                return false;
            } finally {
                globalRefreshPromise = null;
            }
        })();

        return globalRefreshPromise;
    }

    async refresh() {
        const success = await this.performRefresh();
        if (!success) return { success: false };
        return { success: true, data: { accessToken: this.getAccessToken() } };
    }

    async logout() {
        return this.request('/auth/logout', { method: 'POST' }, false);
    }

    async get<T>(endpoint: string): Promise<ApiResponse<T>> {
        return this.request<T>(endpoint);
    }
}

export default BaseApiClient;
