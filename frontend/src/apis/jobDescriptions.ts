import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  JobDescription,
  JobDescriptionData,
  JobDescriptionSummary,
  Paginated,
} from '@resume/shared';
import { http } from './client';

export interface JobDescriptionListParams {
  limit: number;
  offset: number;
  q?: string;
}

export const jobDescriptionsApi = {
  list: (params: JobDescriptionListParams, signal?: AbortSignal) =>
    http.get<Paginated<JobDescriptionSummary>>('/job-descriptions', { query: { ...params }, signal }),
  get: (id: number, signal?: AbortSignal) =>
    http.get<JobDescription>(`/job-descriptions/${id}`, { signal }),
  create: (input: JobDescriptionData) => http.post<JobDescription>('/job-descriptions', input),
  update: (id: number, input: JobDescriptionData) =>
    http.put<JobDescription>(`/job-descriptions/${id}`, input),
  remove: (id: number) => http.delete(`/job-descriptions/${id}`),
};

export const jobDescriptionKeys = {
  all: ['job-descriptions'] as const,
  list: (params: JobDescriptionListParams) => [...jobDescriptionKeys.all, 'list', params] as const,
  detail: (id: number) => [...jobDescriptionKeys.all, 'detail', id] as const,
};

export function useJobDescriptions(params: JobDescriptionListParams) {
  return useQuery({
    queryKey: jobDescriptionKeys.list(params),
    queryFn: ({ signal }) => jobDescriptionsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** The full text of one job description; `id` null means "nothing selected". */
export function useJobDescription(id: number | null) {
  return useQuery({
    queryKey: jobDescriptionKeys.detail(id ?? 0),
    queryFn: ({ signal }) => jobDescriptionsApi.get(id!, signal),
    enabled: id !== null,
  });
}

function useInvalidateJobDescriptions() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: jobDescriptionKeys.all });
}

export function useCreateJobDescription() {
  const invalidate = useInvalidateJobDescriptions();
  return useMutation({ mutationFn: jobDescriptionsApi.create, onSuccess: invalidate });
}

export function useUpdateJobDescription() {
  const invalidate = useInvalidateJobDescriptions();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: JobDescriptionData }) =>
      jobDescriptionsApi.update(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteJobDescription() {
  const invalidate = useInvalidateJobDescriptions();
  return useMutation({ mutationFn: jobDescriptionsApi.remove, onSuccess: invalidate });
}
