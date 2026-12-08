import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  GenerateResumeContentInput,
  GenerateResumeContentResult,
  OpenAiKeyStatus,
} from '@resume/shared';
import { http } from './client';

export const aiApi = {
  keyStatus: () => http.get<OpenAiKeyStatus>('/ai/key'),
  saveKey: (apiKey: string) => http.put<OpenAiKeyStatus>('/ai/key', { apiKey }),
  clearKey: () => http.delete('/ai/key'),
  generateResumeContent: (input: GenerateResumeContentInput) =>
    http.post<GenerateResumeContentResult>('/ai/resume-content', input),
};

export const aiKeys = {
  keyStatus: ['ai', 'key'] as const,
};

export function useOpenAiKeyStatus() {
  return useQuery({ queryKey: aiKeys.keyStatus, queryFn: aiApi.keyStatus });
}

export function useSaveOpenAiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aiApi.saveKey,
    onSuccess: (status) => queryClient.setQueryData(aiKeys.keyStatus, status),
  });
}

export function useClearOpenAiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aiApi.clearKey,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: aiKeys.keyStatus }),
  });
}

export function useGenerateResumeContent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aiApi.generateResumeContent,
    // The key may have expired on the server; refresh what the UI shows.
    onError: () => queryClient.invalidateQueries({ queryKey: aiKeys.keyStatus }),
  });
}
