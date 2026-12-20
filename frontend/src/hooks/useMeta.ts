import { useQuery } from '@tanstack/react-query';
import { fetchMeta } from '../api/meta';

export function useMeta() {
  return useQuery({
    queryKey: ['meta'],
    queryFn: ({ signal }) => fetchMeta(signal),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
