import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { ApiError } from "./client";
import { createAnalysis, getAnalysis, listAnalyses, uploadResume } from "./endpoints";
import type { AnalysisCreate, AnalysisRead, AnalysisSummary, ResumeCreated } from "./types";

export const HISTORY_PAGE_SIZE = 20;

/** Upload a resume PDF. Exposes `progress` (0..1) and `cancel()` alongside the mutation. */
export function useUploadResume() {
  const [progress, setProgress] = useState(0);
  const controller = useRef<AbortController | null>(null);

  const mutation = useMutation<ResumeCreated, ApiError, File>({
    mutationFn: (file) => {
      controller.current = new AbortController();
      setProgress(0);
      return uploadResume(file, { onProgress: setProgress, signal: controller.current.signal });
    },
  });

  return { ...mutation, progress, cancel: () => controller.current?.abort() };
}

export function useCreateAnalysis() {
  const queryClient = useQueryClient();
  return useMutation<AnalysisRead, ApiError, AnalysisCreate>({
    mutationFn: createAnalysis,
    onSuccess: (data) => {
      // The report page can render instantly from this, and history is now stale.
      queryClient.setQueryData(["analysis", data.id], data);
      void queryClient.invalidateQueries({ queryKey: ["analyses"] });
    },
  });
}

export function useAnalysis(id: number | null) {
  return useQuery<AnalysisRead, ApiError>({
    queryKey: ["analysis", id],
    queryFn: () => getAnalysis(id as number),
    enabled: id !== null,
    // A 404 won't fix itself; transient failures get two more tries.
    retry: (count, err) => err.status !== 404 && count < 2,
  });
}

export function useAnalysisHistory() {
  return useInfiniteQuery<AnalysisSummary[], ApiError, InfiniteData<AnalysisSummary[], number>, string[], number>({
    queryKey: ["analyses"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listAnalyses({ limit: HISTORY_PAGE_SIZE, offset: pageParam }),
    // A full page means there may be more; a short page is the end.
    getNextPageParam: (last, all) => (last.length === HISTORY_PAGE_SIZE ? all.length * HISTORY_PAGE_SIZE : undefined),
    retry: 2,
  });
}
