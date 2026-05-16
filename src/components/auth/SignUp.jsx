import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ADMIN_ROLES, useRegistration } from '../../hooks/useRegistration'
import './auth-portal.css'

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  LMS_ADMIN: 'LMS Admin',
}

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

function ArrowRightIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12h14m0 0-6-6m6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function SignUp() {
  const navigate = useNavigate()
  const { register, authError } = useAuth()
  const {
    form,
    errors,
    touched,
    setField,
    validateField,
    validateAll,
    resetForm,
    payloadFromForm,
  } = useRegistration()

  const [submitting, setSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleBlur = (field) => () => {
    validateField(field)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSuccessMessage(null)
    if (!validateAll()) return

    setSubmitting(true)
    try {
      const data = await register(payloadFromForm())
      resetForm()
      setSuccessMessage(`${data.message}`)
      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: {
            employeeId: data.employee_id,
            notice: 'Registration complete. Sign in with your Employee ID and initial password.',
          },
        })
      }, 2200)
    } catch {
      /* authError from context */
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass = (name) =>
    `signup-field__control${errors[name] && touched[name] ? ' signup-field__control--error' : ''}`

  return (
    <div className="signup-page">
      <div className="signup-shell">
        <header className="signup-brand">
          <span className="signup-brand__mark" aria-hidden>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="4"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M8 12h8M12 8v8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="signup-brand__label">Employee Portal</span>
        </header>

        <div className="signup-card">
          <div className="signup-card__step-banner">
            <p className="signup-card__step">STEP 1 OF 3</p>
            <h1 className="signup-card__title">Registration</h1>
            <div
              className="signup-progress"
              role="progressbar"
              aria-valuenow={33}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Registration progress"
            >
              <div className="signup-progress__fill" />
            </div>
          </div>

          <form className="signup-card__body" onSubmit={handleSubmit} noValidate>
            {authError && (
              <p className="signup-alert signup-alert--error" role="alert">
                {authError}
              </p>
            )}
            {successMessage && (
              <p className="signup-alert signup-alert--success" role="status">
                {successMessage}
              </p>
            )}

            <div className="signup-field">
              <label className="signup-field__label" htmlFor="signup-employee-id">
                Employee ID
              </label>
              <input
                id="signup-employee-id"
                className={fieldClass('employeeId')}
                type="text"
                value={form.employeeId}
                onChange={(e) => setField('employeeId', e.target.value)}
                onBlur={handleBlur('employeeId')}
                placeholder="e.g. EMP-12345"
                spellCheck={false}
                autoComplete="username"
              />
              {touched.employeeId && errors.employeeId && (
                <p className="signup-field__error">{errors.employeeId}</p>
              )}
            </div>

            <div className="signup-field">
              <label className="signup-field__label" htmlFor="signup-full-name">
                Full Name
              </label>
              <input
                id="signup-full-name"
                className={fieldClass('fullName')}
                type="text"
                value={form.fullName}
                onChange={(e) => setField('fullName', e.target.value)}
                onBlur={handleBlur('fullName')}
                placeholder="e.g. Jane Doe"
                autoComplete="name"
              />
              {touched.fullName && errors.fullName && (
                <p className="signup-field__error">{errors.fullName}</p>
              )}
            </div>

            <div className="signup-field">
              <label className="signup-field__label" htmlFor="signup-mobile">
                Mobile Number
              </label>
              <input
                id="signup-mobile"
                className={fieldClass('mobileNumber')}
                type="tel"
                value={form.mobileNumber}
                onChange={(e) => setField('mobileNumber', e.target.value)}
                onBlur={handleBlur('mobileNumber')}
                placeholder="e.g. +1 555 0100"
                autoComplete="tel"
              />
              {touched.mobileNumber && errors.mobileNumber && (
                <p className="signup-field__error">{errors.mobileNumber}</p>
              )}
            </div>

            <div className="signup-field">
              <label className="signup-field__label" htmlFor="signup-role">
                Role
              </label>
              <select
                id="signup-role"
                className={`signup-field__control signup-field__control--select${errors.role && touched.role ? ' signup-field__control--error' : ''}`}
                value={form.role}
                onChange={(e) => setField('role', e.target.value)}
                onBlur={handleBlur('role')}
              >
                {ADMIN_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
              {touched.role && errors.role && (
                <p className="signup-field__error">{errors.role}</p>
              )}
            </div>

            <div className="signup-field">
              <label className="signup-field__label" htmlFor="signup-password">
                Password
              </label>
              <div className="login-field__password-wrap">
                <input
                  id="signup-password"
                  className={fieldClass('password') + ' login-field__input--password'}
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setField('password', e.target.value)}
                  onBlur={handleBlur('password')}
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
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
              {touched.password && errors.password && (
                <p className="signup-field__error">{errors.password}</p>
              )}
            </div>

            <div className="signup-field">
              <label className="signup-field__label" htmlFor="signup-confirm-password">
                Confirm Password
              </label>
              <div className="login-field__password-wrap">
                <input
                  id="signup-confirm-password"
                  className={fieldClass('confirmPassword') + ' login-field__input--password'}
                  type={showConfirm ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setField('confirmPassword', e.target.value)}
                  onBlur={handleBlur('confirmPassword')}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="login-field__toggle"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showConfirm} />
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword && (
                <p className="signup-field__error">{errors.confirmPassword}</p>
              )}
            </div>

            <button
              type="submit"
              className="signup-btn"
              disabled={submitting || Boolean(successMessage)}
            >
              <span>
                {submitting ? 'Verifying…' : 'Verify Identity'}
              </span>
              <ArrowRightIcon />
            </button>

            <p className="signup-footer">
              Already registered?{' '}
              <Link className="signup-footer__link" to="/login">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
