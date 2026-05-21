/**
 * Global PWA state and live API integration (Module 9).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api'
const TOKEN_KEY = 'lms_access_token'

export const PwaContext = createContext(null)

/** @param {unknown} data */
function normalizeList(data) {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') {
    if (Array.isArray(data.items)) return data.items
    if (Array.isArray(data.content)) return data.content
    if (Array.isArray(data.trainee_progress)) return data.trainee_progress
    if (Array.isArray(data.progress)) return data.progress
  }
  return []
}

/**
 * @param {string} path
 * @param {{ method?: string, body?: object, token?: string }} [options]
 */
async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const errBody = await response.json()
      const detail = errBody?.detail ?? errBody?.message
      if (typeof detail === 'string') message = detail
      else if (detail) message = JSON.stringify(detail)
    } catch {
      /* non-JSON error body */
    }
    throw new Error(message)
  }

  if (response.status === 204) return null
  return response.json()
}

export function PwaProvider({ children }) {
  const [activeUser, setActiveUser] = useState(null)
  const [module9Content, setModule9Content] = useState([])
  const [traineeProgress, setTraineeProgress] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  const getAuthToken = useCallback(async () => {
    if (activeUser?.token) return activeUser.token
    return AsyncStorage.getItem(TOKEN_KEY)
  }, [activeUser])

  const loginUser = useCallback(async (credentials) => {
    setIsLoading(true)
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: credentials,
      })

      const user = {
        id: data.user_id ?? data.id,
        name: data.name,
        role: data.role,
        token: data.access_token,
      }

      await AsyncStorage.setItem(TOKEN_KEY, data.access_token)
      setActiveUser(user)
      return user
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  const fetchModule9Content = useCallback(async () => {
    const token = await getAuthToken()
    if (!token) {
      throw new Error('Not authenticated')
    }

    const data = await apiRequest('/content', { token })
    const items = normalizeList(data)
    setModule9Content(items)

    const progress = normalizeList(
      data?.trainee_progress ?? data?.progress ?? [],
    )
    if (progress.length > 0) {
      setTraineeProgress(progress)
    }

    return items
  }, [getAuthToken])

  const updateWatchProgress = useCallback(
    async (assetId, progress) => {
      const token = await getAuthToken()
      if (!token || !activeUser) {
        throw new Error('Not authenticated')
      }

      const data = await apiRequest('/progress/update', {
        method: 'POST',
        body: {
          trainee_id: activeUser.id,
          asset_id: assetId,
          progress,
        },
        token,
      })

      const entry = data ?? {
        trainee_id: activeUser.id,
        asset_id: assetId,
        progress,
      }

      setTraineeProgress((prev) => {
        const key = entry.asset_id ?? entry.content_id ?? assetId
        const traineeId = entry.trainee_id ?? activeUser.id
        const idx = prev.findIndex(
          (row) =>
            (row.asset_id ?? row.content_id) === key &&
            (row.trainee_id ?? row.traineeId) === traineeId,
        )
        if (idx === -1) return [...prev, entry]
        const next = [...prev]
        next[idx] = { ...next[idx], ...entry }
        return next
      })

      return entry
    },
    [activeUser, getAuthToken],
  )

  const attestPhysicalTraining = useCallback(
    async (traineeId, assetId) => {
      const token = await getAuthToken()
      if (!token) {
        throw new Error('Not authenticated')
      }

      const data = await apiRequest('/progress/attest', {
        method: 'POST',
        body: { trainee_id: traineeId, asset_id: assetId },
        token,
      })

      const entry = data ?? {
        trainee_id: traineeId,
        asset_id: assetId,
        attested: true,
        attested_at: new Date().toISOString(),
      }

      setTraineeProgress((prev) => {
        const key = entry.asset_id ?? entry.content_id ?? assetId
        const idx = prev.findIndex(
          (row) =>
            (row.asset_id ?? row.content_id) === key &&
            (row.trainee_id ?? row.traineeId) === traineeId,
        )
        if (idx === -1) return [...prev, entry]
        const next = [...prev]
        next[idx] = { ...next[idx], ...entry }
        return next
      })

      return entry
    },
    [getAuthToken],
  )

  useEffect(() => {
    if (!activeUser) {
      setModule9Content([])
      setTraineeProgress([])
      return
    }

    let cancelled = false

    ;(async () => {
      setIsLoading(true)
      try {
        await fetchModule9Content()
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load Module 9 content:', error)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [activeUser, fetchModule9Content])

  const value = useMemo(
    () => ({
      activeUser,
      module9Content,
      traineeProgress,
      isLoading,
      loginUser,
      fetchModule9Content,
      updateWatchProgress,
      attestPhysicalTraining,
    }),
    [
      activeUser,
      module9Content,
      traineeProgress,
      isLoading,
      loginUser,
      fetchModule9Content,
      updateWatchProgress,
      attestPhysicalTraining,
    ],
  )

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>
}

export function usePwa() {
  const context = useContext(PwaContext)
  if (!context) {
    throw new Error('usePwa must be used within a PwaProvider')
  }
  return context
}
