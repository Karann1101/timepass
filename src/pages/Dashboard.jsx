import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../components/auth/auth-portal.css'

export default function Dashboard() {
  const { activeUser, isAuthenticated, isLoading, logout } = useAuth()

  if (isLoading) {
    return (
      <div className="auth-portal">
        <p className="auth-portal__subtitle">Loading dashboard…</p>
      </div>
    )
  }

  if (!isAuthenticated || !activeUser) {
    return <Navigate to="/login" replace />
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b0f19',
        color: '#f5f7f8',
        fontFamily: 'Manrope, system-ui, sans-serif',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 28px',
          borderBottom: '1px solid #2e4b6b',
          background: '#121826',
        }}
      >
        <div>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#00aeef',
            }}
          >
            Command Dashboard
          </span>
          <h1 style={{ margin: '4px 0 0', fontSize: '1.25rem' }}>
            Welcome, {activeUser.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={logout}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            border: '1px solid #2e4b6b',
            background: 'transparent',
            color: '#f5f7f8',
            cursor: 'pointer',
          }}
        >
          Log out
        </button>
      </header>

      <main style={{ padding: '28px' }}>
        <div
          style={{
            maxWidth: 720,
            padding: 24,
            borderRadius: 12,
            background: '#121826',
            border: '1px solid #2e4b6b',
          }}
        >
          <p style={{ margin: 0, color: '#94a3b8' }}>Active session</p>
          <p style={{ margin: '8px 0 0', fontSize: '1.1rem' }}>
            Role: <strong style={{ color: '#00aeef' }}>{activeUser.role}</strong>
          </p>
          <p style={{ margin: '8px 0 0', color: '#94a3b8' }}>
            User ID: {activeUser.id}
          </p>
        </div>
      </main>
    </div>
  )
}
