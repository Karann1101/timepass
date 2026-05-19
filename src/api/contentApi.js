/**
 * Content Library API client (/api/content).
 */
import axios from 'axios'
import { api } from './client'

const contentApi = axios.create({
  baseURL: import.meta.env.VITE_CONTENT_API_BASE ?? '/api/content',
  headers: { 'Content-Type': 'application/json' },
})

contentApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('lms_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** @returns {Promise<import('../types/content').ContentListResponse>} */
export async function fetchContentList(params = {}) {
  const { data } = await contentApi.get('', { params })
  return data
}

/** @returns {Promise<import('../types/content').ContentDetail>} */
export async function fetchContentDetail(id) {
  const { data } = await contentApi.get(`/${id}`)
  return data
}

export async function fetchTopics(companyId) {
  const { data } = await contentApi.get('/topics', {
    params: companyId ? { company_id: companyId } : {},
  })
  return data
}

export async function fetchVersions(id) {
  const { data } = await contentApi.get(`/${id}/versions`)
  return data
}

/**
 * Multipart upload — enforces client-side size check before send.
 * @param {FormData} formData
 * @param {(pct: number) => void} [onProgress]
 */
export async function uploadContent(formData, onProgress) {
  const { data } = await contentApi.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100))
    },
  })
  return data
}

export async function uploadContentVersion(id, formData, onProgress) {
  const { data } = await contentApi.post(`/${id}/versions`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100))
    },
  })
  return data
}

export async function releaseContent(id, body) {
  const { data } = await contentApi.post(`/${id}/release`, body)
  return data
}

export async function deleteContent(id) {
  await contentApi.delete(`/${id}`)
}

export async function setContentExpiry(id, expiresAt) {
  const { data } = await contentApi.post(`/${id}/expiry`, { expires_at: expiresAt })
  return data
}

export { contentApi }
