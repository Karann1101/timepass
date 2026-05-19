/**
 * React Query hooks for Content Library API.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteContent,
  fetchContentDetail,
  fetchContentList,
  fetchTopics,
  fetchVersions,
  releaseContent,
  setContentExpiry,
  uploadContent,
  uploadContentVersion,
} from '../api/contentApi'

const CONTENT_KEY = ['content']

/**
 * Paginated list with filters for ContentLibrary grid.
 */
export function useContentList(filters) {
  return useQuery({
    queryKey: [...CONTENT_KEY, 'list', filters],
    queryFn: () => fetchContentList(filters),
  })
}

export function useContentDetail(id) {
  return useQuery({
    queryKey: [...CONTENT_KEY, 'detail', id],
    queryFn: () => fetchContentDetail(id),
    enabled: Boolean(id),
  })
}

export function useTopics(companyId) {
  return useQuery({
    queryKey: [...CONTENT_KEY, 'topics', companyId],
    queryFn: () => fetchTopics(companyId),
  })
}

export function useContentVersions(id) {
  return useQuery({
    queryKey: [...CONTENT_KEY, 'versions', id],
    queryFn: () => fetchVersions(id),
    enabled: Boolean(id),
  })
}

export function useUploadContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ formData, onProgress }) => uploadContent(formData, onProgress),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTENT_KEY }),
  })
}

export function useUploadVersion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, formData, onProgress }) =>
      uploadContentVersion(id, formData, onProgress),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTENT_KEY }),
  })
}

export function useReleaseContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }) => releaseContent(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTENT_KEY }),
  })
}

export function useDeleteContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteContent,
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTENT_KEY }),
  })
}

export function useSetExpiry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, expiresAt }) => setContentExpiry(id, expiresAt),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONTENT_KEY }),
  })
}
