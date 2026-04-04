interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    pagination?: {
        total: number;
        page: number;
        totalPages: number;
        limit: number;
    };
}

const ACCESS_TOKEN_KEY = 'access_token';

class BaseApiClient {
    protected baseUrl: string;
    // Access token lives in memory (primary) + sessionStorage (tab-persistent)
    private accessToken: string | null = null;

    // Refresh token request queue — prevents multiple concurrent refresh calls
    private refreshPromise: Promise<boolean> | null = null;

    constructor(baseUrl?: string) {
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        const BASE_URL = API_BASE_URL.includes('/api/v1') ? API_BASE_URL : `${API_BASE_URL}/api/v1`;
        this.baseUrl = baseUrl || BASE_URL;

        // Restore from sessionStorage on init (survives page reload within the same tab)
        if (typeof window !== 'undefined') {
            this.accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
        }
    }

    setAccessToken(token: string | null) {
        this.accessToken = token;
        if (typeof window !== 'undefined') {
            if (token) {
                sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
            } else {
                sessionStorage.removeItem(ACCESS_TOKEN_KEY);
            }
        }
    }

    clearAccessToken() {
        this.setAccessToken(null);
    }

    getAccessToken(): string | null {
        if (!this.accessToken && typeof window !== 'undefined') {
            this.accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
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

            if (response.status === 401 && retry) {
                // Try to refresh and retry once
                const refreshed = await this.performRefresh();
                if (refreshed) {
                    return this.request<T>(endpoint, options, false);
                }
                return { success: false, error: 'Session expired. Please log in again.' };
            }

            const data = await response.json();

            if (!response.ok) {
                return {
                    success: false,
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
        if (this.refreshPromise) {
            return this.refreshPromise;
        }

        this.refreshPromise = (async () => {
            try {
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
                }
                this.clearAccessToken();
                return false;
            } catch {
                this.clearAccessToken();
                return false;
            } finally {
                this.refreshPromise = null;
            }
        })();

        return this.refreshPromise;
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
