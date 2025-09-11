import { useState, useEffect } from 'react';

const COMPARISON_STORAGE_KEY = 'chauffagedb-comparison';
const MAX_COMPARISON_ITEMS = 4;

export function useComparison() {
  const [comparison, setComparison] = useState<string[]>([]);

  // Load comparison from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(COMPARISON_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setComparison(Array.isArray(parsed) ? parsed : []);
      }
    } catch (error) {
      console.error('Failed to load comparison from localStorage:', error);
    }
  }, []);

  // Save comparison to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(COMPARISON_STORAGE_KEY, JSON.stringify(comparison));
    } catch (error) {
      console.error('Failed to save comparison to localStorage:', error);
    }
  }, [comparison]);

  const addToComparison = (equipmentId: string) => {
    setComparison(prev => {
      if (prev.includes(equipmentId)) {
        return prev;
      }
      if (prev.length >= MAX_COMPARISON_ITEMS) {
        // Remove the first item to make room for the new one
        return [...prev.slice(1), equipmentId];
      }
      return [...prev, equipmentId];
    });
  };

  const removeFromComparison = (equipmentId: string) => {
    setComparison(prev => prev.filter(id => id !== equipmentId));
  };

  const clearComparison = () => {
    setComparison([]);
  };

  const isInComparison = (equipmentId: string) => {
    return comparison.includes(equipmentId);
  };

  return {
    comparison,
    addToComparison,
    removeFromComparison,
    clearComparison,
    isInComparison,
    canAddMore: comparison.length < MAX_COMPARISON_ITEMS,
  };
}
