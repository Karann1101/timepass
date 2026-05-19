/**
 * Trainee Content Library API (/api/content).
 */
import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

const TOKEN_KEY = 'lms_access_token'

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000/api/content',
})

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export async function fetchCatalog(params = {}) {
  const { data } = await api.get('', { params })
  return data
}

export async function fetchContentDetail(id) {
  const { data } = await api.get(`/${id}`)
  return data
}

export async function logAccess(id, body) {
  const { data } = await api.post(`/${id}/log`, body)
  return data
}

export { api }
