import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import './auth-portal.css'

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M2.036 12.322a1 1 0 0 1 0-.644C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    )
  }

  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, logout, authError, isLoading, isAuthenticated } = useAuth()
  const [employeeId, setEmployeeId] = useState(
    () => location.state?.employeeId ?? '',
  )
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const notice = location.state?.notice
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const next = {}
    if (!employeeId.trim()) next.employeeId = 'Employee ID is required'
    if (!password) next.password = 'Password is required'
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    try {
      const data = await login(employeeId.trim().toUpperCase(), password)
      const allowedRoles = ['SUPER_ADMIN', 'LMS_ADMIN']
      if (!allowedRoles.includes(data.role)) {
        logout()
        setFieldErrors({
          role: 'Access denied. This portal is for administrators only.',
        })
        return
      }
      navigate('/dashboard', { replace: true })
    } catch {
      /* authError surfaced from context */
    } finally {
      setSubmitting(false)
    }
  }

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  if (isLoading) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-card__banner">
            <h1 className="login-card__title">Welcome Back</h1>
            <p className="login-card__subtitle">LMS Portal Login</p>
          </div>
          <div className="login-card__body">
            <p className="login-card__status">Verifying your session…</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__banner">
          <h1 className="login-card__title">Welcome Back</h1>
          <p className="login-card__subtitle">
            Sign in to access the command dashboard
          </p>
        </div>

        <form className="login-card__body" onSubmit={handleSubmit} noValidate>
          {notice && (
            <p className="login-alert login-alert--success" role="status">
              {notice}
            </p>
          )}
          {authError && (
            <p className="login-alert login-alert--error" role="alert">
              {authError}
            </p>
          )}
          {fieldErrors.role && (
            <p className="login-alert login-alert--error" role="alert">
              {fieldErrors.role}
            </p>
          )}

          <div className="login-field">
            <label className="login-field__label" htmlFor="login-employee-id">
              Employee ID
            </label>
            <input
              id="login-employee-id"
              className={`login-field__input${fieldErrors.employeeId ? ' login-field__input--error' : ''}`}
              type="text"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="e.g. EMP-12345"
              autoComplete="username"
              spellCheck={false}
            />
            {fieldErrors.employeeId && (
              <p className="login-field__error">{fieldErrors.employeeId}</p>
            )}
          </div>

          <div className="login-field">
            <label className="login-field__label" htmlFor="login-password">
              Password
            </label>
            <div className="login-field__password-wrap">
              <input
                id="login-password"
                className={`login-field__input login-field__input--password${fieldErrors.password ? ' login-field__input--error' : ''}`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-field__toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
            {fieldErrors.password && (
              <p className="login-field__error">{fieldErrors.password}</p>
            )}
          </div>

          <button type="submit" className="login-btn" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>

          <p className="login-footer">
            New employee?{' '}
            <Link className="login-footer__link" to="/signup">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
