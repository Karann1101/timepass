import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { api, TOKEN_KEY } from '../api/client'
import { decodeAccessToken, isTokenExpired } from '../utils/jwt'

/** @typedef {'SUPER_ADMIN' | 'LMS_ADMIN' | 'TRAINER' | 'TRAINEE'} UserRole */

/** @typedef {{ id: number, name: string, role: UserRole }} ActiveUser */

export const ROLES = /** @type {const} */ ([
  'SUPER_ADMIN',
  'LMS_ADMIN',
  'TRAINER',
  'TRAINEE',
])

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  LMS_ADMIN: 'LMS Admin',
  TRAINER: 'Trainer',
  TRAINEE: 'Trainee',
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [activeUser, setActiveUser] = useState(/** @type {ActiveUser | null} */ (null))
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState(/** @type {string | null} */ (null))

  const applySession = useCallback((token, user) => {
    localStorage.setItem(TOKEN_KEY, token)
    setActiveUser({
      id: user.id,
      name: user.name,
      role: user.role,
    })
    setIsAuthenticated(true)
    setAuthError(null)
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setActiveUser(null)
    setIsAuthenticated(false)
    setAuthError(null)
  }, [])

  const hydrateFromStorage = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      setIsLoading(false)
      return
    }

    try {
      const claims = decodeAccessToken(token)
      if (isTokenExpired(claims.exp)) {
        clearSession()
        return
      }
      const adminRoles = ['SUPER_ADMIN', 'LMS_ADMIN']
      if (!adminRoles.includes(claims.role)) {
        clearSession()
        return
      }
      setActiveUser({
        id: claims.id,
        name: claims.name,
        role: claims.role,
      })
      setIsAuthenticated(true)
    } catch {
      clearSession()
    } finally {
      setIsLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    hydrateFromStorage()
  }, [hydrateFromStorage])

  const register = useCallback(async (registration) => {
    setAuthError(null)
    try {
      const { data } = await api.post('/auth/register', {
        employee_id: registration.employee_id,
        full_name: registration.full_name,
        mobile_number: registration.mobile_number,
        role: registration.role,
        password: registration.password,
      })
      return data
    } catch (err) {
      const status = err.response?.status
      const detail = err.response?.data?.detail
      let message = 'Registration failed'
      if (status === 401) {
        message =
          'Unauthorized — check that the API server is running and reachable (see browser Network tab for the failing URL).'
      } else if (typeof detail === 'string') {
        message = detail
      } else if (Array.isArray(detail)) {
        message = detail.map((d) => d.msg ?? d).join(', ')
      } else if (err.code === 'ERR_NETWORK') {
        message =
          'Cannot reach the API server. From the project root run: uvicorn server.main:app --reload --port 8000'
      }
      setAuthError(message)
      throw err
    }
  }, [])

  const login = useCallback(
    async (employeeId, password) => {
      setAuthError(null)
      try {
        const { data } = await api.post('/auth/login', {
          employee_id: employeeId,
          password,
        })

        const claims = decodeAccessToken(data.access_token)
        applySession(data.access_token, {
          id: data.user_id ?? claims.id,
          name: data.name ?? claims.name,
          role: data.role ?? claims.role,
        })
        return data
      } catch (err) {
        const message =
          err.response?.data?.detail ??
          err.message ??
          'Login failed'
        setAuthError(typeof message === 'string' ? message : 'Login failed')
        clearSession()
        throw err
      }
    },
    [applySession, clearSession],
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  /**
   * Prototype-only: hot-swap UI role without a new login round-trip.
   * API calls still use the signed JWT until you log in again.
   */
  const switchRole = useCallback((targetRole) => {
    if (!ROLES.includes(targetRole)) return
    setActiveUser((prev) => {
      const base = prev ?? {
        id: 0,
        name: 'Prototype Evaluator',
        role: targetRole,
      }
      return { ...base, role: targetRole }
    })
    setIsAuthenticated(true)
  }, [])

  const value = useMemo(
    () => ({
      activeUser,
      isAuthenticated,
      isLoading,
      authError,
      register,
      login,
      logout,
      switchRole,
    }),
    [
      activeUser,
      isAuthenticated,
      isLoading,
      authError,
      register,
      login,
      logout,
      switchRole,
    ],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      {import.meta.env.DEV && <PrototypeRoleSwitcher />}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}

/** Prototype-only: limited to admin-tier roles for testing */
const PROTOTYPE_ROLES = ['SUPER_ADMIN', 'LMS_ADMIN']

function PrototypeRoleSwitcher() {
  const { activeUser, switchRole } = useAuth()
  const currentRole = activeUser?.role ?? PROTOTYPE_ROLES[0]

  return (
    <DevRolePanel>
      <label htmlFor="prototype-role-select">
        <span className="dev-panel__title">Prototype role</span>
        <select
          id="prototype-role-select"
          value={currentRole}
          onChange={(e) => switchRole(e.target.value)}
        >
          {PROTOTYPE_ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
      </label>
      <p className="dev-panel__meta">
        {activeUser
          ? `${activeUser.name} · id ${activeUser.id}`
          : 'UI-only role override (log in for API token)'}
      </p>
    </DevRolePanel>
  )
}

function DevRolePanel({ children }) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        zIndex: 9999,
        minWidth: 220,
        padding: '12px 14px',
        borderRadius: 10,
        background: 'rgba(15, 25, 35, 0.94)',
        border: '1px solid #2e4b6b',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
        color: '#f5f7f8',
        fontFamily: 'Manrope, system-ui, sans-serif',
        fontSize: 13,
      }}
    >
      <style>{`
        .dev-panel__title {
          display: block;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #2e4b6b;
          margin-bottom: 6px;
        }
        .dev-panel__meta {
          margin: 8px 0 0;
          font-size: 11px;
          color: #94a3b8;
        }
        #prototype-role-select {
          width: 100%;
          padding: 8px 10px;
          border-radius: 6px;
          border: 1px solid #2e4b6b;
          background: #0a1118;
          color: #f5f7f8;
          font-size: 13px;
          cursor: pointer;
        }
      `}</style>
      {children}
    </div>
  )
}
