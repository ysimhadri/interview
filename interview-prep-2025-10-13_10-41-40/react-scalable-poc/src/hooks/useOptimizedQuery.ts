import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { useCallback, useRef, useEffect } from 'react';
import { AxiosError } from 'axios';

interface OptimizedQueryOptions<TData> extends UseQueryOptions<TData, AxiosError> {
  cacheTime?: number;
  staleTime?: number;
  refetchOnMount?: boolean;
  refetchOnWindowFocus?: boolean;
  optimisticUpdate?: boolean;
}

interface OptimizedMutationOptions<TData, TVariables> extends UseMutationOptions<TData, AxiosError, TVariables> {
  invalidateQueries?: string[];
  optimisticUpdate?: (variables: TVariables) => void;
  rollback?: () => void;
}

// Custom hook for optimized data fetching with caching strategies
export function useOptimizedQuery<TData = unknown>(
  queryKey: string[],
  queryFn: () => Promise<TData>,
  options?: OptimizedQueryOptions<TData>
) {
  const abortControllerRef = useRef<AbortController>();

  // Cancel previous requests
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [queryKey]);

  const enhancedQueryFn = useCallback(async () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    try {
      return await queryFn();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request cancelled');
      }
      throw error;
    }
  }, [queryFn]);

  return useQuery({
    queryKey,
    queryFn: enhancedQueryFn,
    staleTime: options?.staleTime ?? 5 * 60 * 1000, // 5 minutes default
    gcTime: options?.cacheTime ?? 10 * 60 * 1000, // 10 minutes default
    refetchOnMount: options?.refetchOnMount ?? true,
    refetchOnWindowFocus: options?.refetchOnWindowFocus ?? false,
    ...options,
  });
}

// Custom hook for optimized mutations with optimistic updates
export function useOptimizedMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: OptimizedMutationOptions<TData, TVariables>
) {
  const queryClient = useQueryClient();
  const previousDataRef = useRef<any>();

  return useMutation({
    mutationFn,
    onMutate: async (variables) => {
      // Optimistic update
      if (options?.optimisticUpdate) {
        options.optimisticUpdate(variables);
      }

      // Cancel outgoing refetches
      if (options?.invalidateQueries) {
        await Promise.all(
          options.invalidateQueries.map((key) =>
            queryClient.cancelQueries({ queryKey: [key] })
          )
        );

        // Snapshot previous values
        previousDataRef.current = options.invalidateQueries.reduce((acc, key) => {
          acc[key] = queryClient.getQueryData([key]);
          return acc;
        }, {} as Record<string, any>);
      }

      // Call original onMutate if provided
      if (options?.onMutate) {
        return options.onMutate(variables);
      }
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update on error
      if (options?.rollback) {
        options.rollback();
      }

      // Restore previous values
      if (previousDataRef.current && options?.invalidateQueries) {
        options.invalidateQueries.forEach((key) => {
          if (previousDataRef.current[key] !== undefined) {
            queryClient.setQueryData([key], previousDataRef.current[key]);
          }
        });
      }

      // Call original onError if provided
      if (options?.onError) {
        options.onError(error, variables, context);
      }
    },
    onSuccess: (data, variables, context) => {
      // Invalidate and refetch
      if (options?.invalidateQueries) {
        options.invalidateQueries.forEach((key) => {
          queryClient.invalidateQueries({ queryKey: [key] });
        });
      }

      // Call original onSuccess if provided
      if (options?.onSuccess) {
        options.onSuccess(data, variables, context);
      }
    },
    onSettled: (data, error, variables, context) => {
      // Clean up
      previousDataRef.current = undefined;

      // Call original onSettled if provided
      if (options?.onSettled) {
        options.onSettled(data, error, variables, context);
      }
    },
    ...options,
  });
}

// Hook for prefetching data
export function usePrefetch() {
  const queryClient = useQueryClient();

  const prefetchQuery = useCallback(
    async <TData = unknown>(
      queryKey: string[],
      queryFn: () => Promise<TData>,
      staleTime = 10 * 1000 // 10 seconds default
    ) => {
      await queryClient.prefetchQuery({
        queryKey,
        queryFn,
        staleTime,
      });
    },
    [queryClient]
  );

  return { prefetchQuery };
}

// Hook for infinite scrolling with React Query
export function useInfiniteScroll<TData = unknown>(
  queryKey: string[],
  queryFn: ({ pageParam }: { pageParam: number }) => Promise<TData>,
  options?: {
    getNextPageParam?: (lastPage: TData, pages: TData[]) => number | undefined;
    getPreviousPageParam?: (firstPage: TData, pages: TData[]) => number | undefined;
  }
) {
  return useInfiniteQuery({
    queryKey,
    queryFn,
    getNextPageParam: options?.getNextPageParam,
    getPreviousPageParam: options?.getPreviousPageParam,
    initialPageParam: 0,
  });
}

// Hook for polling data
export function usePolling<TData = unknown>(
  queryKey: string[],
  queryFn: () => Promise<TData>,
  interval: number = 5000,
  enabled: boolean = true
) {
  return useQuery({
    queryKey,
    queryFn,
    refetchInterval: enabled ? interval : false,
    refetchIntervalInBackground: true,
  });
}