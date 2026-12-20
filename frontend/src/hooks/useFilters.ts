import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchFilters } from '../api/filters';
import type { FilterState } from '../api/types';

const FILTER_KEYS: (keyof FilterState)[] = [
  'route',
  'location',
  'year',
  'month',
  'season',
  'disruptionType',
];

export function useFilterOptions() {
  return useQuery({
    queryKey: ['filters'],
    queryFn: ({ signal }) => fetchFilters(signal),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function useUrlFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters: FilterState = useMemo(() => {
    const out: FilterState = {};
    for (const key of FILTER_KEYS) {
      const val = searchParams.get(key);
      if (val && val.trim().length > 0) {
        out[key] = val.trim();
      }
    }
    return out;
  }, [searchParams]);

  const setFilter = useCallback(
    (key: keyof FilterState, value: string | undefined) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value || value.trim() === '') {
            next.delete(key);
          } else {
            next.set(key, value.trim());
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const key of FILTER_KEYS) {
          next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const activeCount = useMemo(
    () => FILTER_KEYS.filter((k) => Boolean(filters[k])).length,
    [filters],
  );

  return { filters, setFilter, clearFilters, activeCount };
}
