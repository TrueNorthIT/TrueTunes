import { queryOptions, useQuery } from '@tanstack/react-query';
import { GC_HOUR, STALE } from '../lib/queryDefaults';
import { useDisplayName } from './useDisplayName';

export const wrappedKeys = {
  all: ['wrapped'] as const,
  year: (year: number) => ['wrapped', year] as const,
};

/** The year-in-review. A `{ error }` reply becomes a query error. A look-back changes slowly, so it stays fresh for half an hour. */
export const wrappedQueryOptions = (year: number) =>
  queryOptions({
    queryKey: wrappedKeys.year(year),
    queryFn: async (): Promise<WrappedResult> => {
      const res = await window.sonos.fetchWrapped(year);
      if ('error' in res) throw new Error(res.error);
      return res;
    },
    staleTime: STALE.halfHour,
    gcTime: GC_HOUR,
    retry: 1,
  });

export function useWrapped(year: number) {
  return useQuery(wrappedQueryOptions(year));
}

/** The office section plus the signed-in person's own (null when they are under the threshold or not signed in). */
export function useMyWrapped(year: number) {
  const { data, isLoading, error } = useWrapped(year);
  const name = useDisplayName();
  return {
    office: data?.office ?? null,
    me: (name && data?.people.find((p) => p.userId === name)) || null,
    minQueues: data?.minQueues ?? null,
    dataFrom: data?.dataFrom ?? null,
    dataTo: data?.dataTo ?? null,
    isLoading,
    error,
  };
}
