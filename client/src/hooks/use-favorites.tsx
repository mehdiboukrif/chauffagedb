import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { type UserFavorite } from '@shared/schema';

const FAVORITES_STORAGE_KEY = 'chauffagedb-favorites';

export function useFavorites(userId: string) {
  const [localFavorites, setLocalFavorites] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // Load favorites from localStorage on mount (fallback)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setLocalFavorites(Array.isArray(parsed) ? parsed : []);
      }
    } catch (error) {
      console.error('Failed to load favorites from localStorage:', error);
    }
  }, []);

  // Fetch favorites from server
  const { data: serverFavorites } = useQuery<string[]>({
    queryKey: ['/api/favorites', userId],
    queryFn: async () => {
      try {
        const response = await fetch(`/api/favorites/${userId}`);
        if (!response.ok) {
          if (response.status === 404) return [];
          throw new Error('Failed to fetch favorites');
        }
        const favorites = await response.json();
        const favoriteIds = favorites.map((f: any) => f.id);
        return favoriteIds;
      } catch (error) {
        console.error('Failed to fetch server favorites:', error);
        return localFavorites;
      }
    },
    enabled: !!userId,
  });

  // Merge server and local favorites
  const favorites = serverFavorites || localFavorites;

  // Save favorites to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch (error) {
      console.error('Failed to save favorites to localStorage:', error);
    }
  }, [favorites]);

  // Add favorite mutation
  const addFavoriteMutation = useMutation({
    mutationFn: async (equipmentId: string) => {
      return apiRequest('POST', '/api/favorites', { userId, equipmentId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/favorites', userId] });
      queryClient.invalidateQueries({ queryKey: ['/api/equipment'] });
    },
    onError: (error, equipmentId) => {
      console.error('Failed to add favorite:', error);
      // Fallback to local storage
      setLocalFavorites(prev => [...prev, equipmentId]);
    },
  });

  // Remove favorite mutation
  const removeFavoriteMutation = useMutation({
    mutationFn: async (equipmentId: string) => {
      return apiRequest('DELETE', '/api/favorites', { userId, equipmentId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/favorites', userId] });
      queryClient.invalidateQueries({ queryKey: ['/api/equipment'] });
    },
    onError: (error, equipmentId) => {
      console.error('Failed to remove favorite:', error);
      // Fallback to local storage
      setLocalFavorites(prev => prev.filter(id => id !== equipmentId));
    },
  });

  const toggleFavorite = (equipmentId: string) => {
    if (favorites.includes(equipmentId)) {
      removeFavoriteMutation.mutate(equipmentId);
    } else {
      addFavoriteMutation.mutate(equipmentId);
    }
  };

  const isFavorite = (equipmentId: string) => {
    return favorites.includes(equipmentId);
  };

  return {
    favorites,
    toggleFavorite,
    isFavorite,
    isLoading: addFavoriteMutation.isPending || removeFavoriteMutation.isPending,
  };
}
