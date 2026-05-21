import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import RbacSettings from '../components/admin/RbacSettings'
import UserManagement from '../components/admin/UserManagement'
import Reports from '../components/admin/Reports'
import ContentLibraryView from '../components/admin/ContentLibraryView'
import ContentDetailView from './ContentDetailView'
import '../components/auth/auth-portal.css'

function LayoutIcon({ type }) {
  const icons = {
    dashboard: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
    users: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    rbac: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    content: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
    reports: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  }
  return icons[type] || null
}

export default function Dashboard({ shell }) {
  const { activeUser, isAuthenticated, isLoading, logout } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState(
    shell === 'content' ? 'content' : shell === 'content-detail' ? 'content' : 'dashboard',
  )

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

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'users', label: 'User Management', icon: 'users' },
    { id: 'rbac', label: 'RBAC Settings', icon: 'rbac' },
    { id: 'content', label: 'Content Library (Module 9 Hub)', icon: 'content' },
    { id: 'reports', label: 'Reports', icon: 'reports' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0b0f19', color: '#f5f7f8', fontFamily: 'Manrope, system-ui, sans-serif' }}>
      {/* Left Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: '#0B111E', borderRight: '1px solid #1e293b', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '24px 20px' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#00aeef', letterSpacing: '0.02em' }}>Admin Portal</h2>
        </div>
        
        <nav style={{ flex: 1, padding: '0 12px' }}>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {menuItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => {
                      setActiveTab(item.id)
                      if (item.id === 'content') navigate('/content')
                      else if (item.id !== 'content') navigate('/dashboard')
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: isActive ? '#1e293b' : 'transparent',
                      color: isActive ? '#00aeef' : '#94a3b8',
                      fontSize: '0.95rem',
                      fontWeight: isActive ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <LayoutIcon type={item.icon} />
                    </span>
                    {item.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* System Health Footer */}
        <div style={{ padding: '20px', borderTop: '1px solid #1e293b', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px rgba(16, 185, 129, 0.4)' }} />
            <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600 }}>System Health</span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: '#64748b' }}>All systems operational</p>
        </div>
      </aside>

      {/* Right Main Panel */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 32px', background: '#121826', borderBottom: '1px solid #1e293b' }}>
          <div>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#00aeef' }}>Command Dashboard</span>
            <h1 style={{ margin: '4px 0 0', fontSize: '1.25rem', fontWeight: 600 }}>Welcome, {activeUser.name}</h1>
          </div>
          <button
            onClick={logout}
            style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #2e4b6b', background: 'transparent', color: '#f5f7f8', fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer', transition: 'background 0.2s' }}
            onMouseOver={e => e.currentTarget.style.background = '#1e293b'}
            onMouseOut={e => e.currentTarget.style.background = 'transparent'}
          >
            Log out
          </button>
        </header>

        {/* Dynamic Component Viewport */}
        <div style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
          {activeTab === 'dashboard' && (
            <div style={{ maxWidth: 720, padding: 24, borderRadius: 12, background: '#121826', border: '1px solid #1e293b' }}>
              <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.9rem', fontWeight: 500 }}>Active session</p>
              <p style={{ margin: '8px 0 0', fontSize: '1.1rem' }}>Role: <strong style={{ color: '#00aeef' }}>{activeUser.role}</strong></p>
              <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: '0.9rem' }}>User ID: {activeUser.id}</p>
            </div>
          )}
          {activeTab === 'users' && <UserManagement />}
          {activeTab === 'rbac' && <RbacSettings />}
          {shell === 'content-detail' ? (
            <ContentDetailView />
          ) : (
            activeTab === 'content' && <ContentLibraryView />
          )}
          {activeTab === 'reports' && <Reports />}
        </div>
      </main>
    </div>
  )
}
