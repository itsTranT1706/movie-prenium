import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api/client';

// Types
export interface SearchHistoryItem {
  id: string;
  userId: string;
  query: string;
  createdAt: string;
  updatedAt: string;
}

// Queries
export const useSearchHistory = (enabled: boolean = true) => {
  return useQuery({
    queryKey: ['search-history'],
    queryFn: async () => {
      // Return data directly if backend returns array
      const response = await apiClient.get('/search-history');
      return (response as any) || [];
    },
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useSearchSuggestions = (keyword: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['search-suggestions', keyword],
    queryFn: async () => {
      const response = await apiClient.get(`/search-history/suggestions?q=${encodeURIComponent(keyword)}`);
      return (response as any) || [];
    },
    enabled,
    staleTime: 1000 * 60, // 1 minute
  });
};

// Mutations
export const useSaveSearchHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ query, mode }: { query: string; mode?: 'normal' | 'smart' }) => {
      if (!query || !query.trim()) return null;
      
      if (typeof window !== 'undefined') {
        return apiClient.request('/search-history', { 
          method: 'POST', 
          body: JSON.stringify({ query: query.trim(), mode }) 
        });
      }
      return null;
    },
    onSuccess: () => {
      // Invalidate the cache to fetch new history next time
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
  });
};

export const useDeleteSearchHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      return apiClient.request(`/search-history/${id}`, { method: 'DELETE' });
    },
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ['search-history'] });
      const previousHistory = queryClient.getQueryData<SearchHistoryItem[]>(['search-history']);
      
      // Optimistically update
      if (previousHistory) {
        queryClient.setQueryData<SearchHistoryItem[]>(
          ['search-history'],
          previousHistory.filter((item) => item.id !== deletedId)
        );
      }
      
      return { previousHistory };
    },
    onError: (err, deletedId, context) => {
      if (context?.previousHistory) {
        queryClient.setQueryData(['search-history'], context.previousHistory);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
  });
};

export const useClearAllSearchHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      return apiClient.request('/search-history', { method: 'DELETE' });
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['search-history'] });
      queryClient.setQueryData(['search-history'], []);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
  });
};
