import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'

/* ──────────────────── feature matrix schema ──────────────────── */

const SECTIONS = [
  {
    label: 'Content Management',
    features: [
      { key: 'upload_content',              display: 'Upload Content (Video/Audio/PDF)' },
      { key: 'edit_content_metadata',       display: 'Edit Content Metadata' },
      { key: 'delete_content',              display: 'Delete Content' },
      { key: 'toggle_content_lock',         display: 'Toggle Content Lock (Timed Release)' },
      { key: 'set_prestudy_release_window', display: 'Set Pre-Study Release Window (48-72h)' },
      { key: 'manage_content_versions',     display: 'Manage Content Versions' },
      { key: 'assign_category_tags',        display: 'Assign Category Tags' },
      { key: 'set_copyright_expiry_date',   display: 'Set Copyright Expiry Date' },
      { key: 'view_knowledge_base_library', display: 'View Knowledge Base Library' },
      { key: 'view_watermarked_content',    display: 'View Watermarked Content' },
    ],
  },
  {
    label: 'User Management',
    features: [
      { key: 'create_new_user',        display: 'Create New User' },
      { key: 'edit_user_profile',      display: 'Edit User Profile' },
      { key: 'deactivate_user_account',display: 'Deactivate User Account' },
      { key: 'bulk_upload_users',      display: 'Bulk Upload Users (CSV)' },
      { key: 'assign_roles',          display: 'Assign Roles' },
      { key: 'view_all_users',        display: 'View All Users' },
    ],
  },
  {
    label: 'Reporting & Analytics',
    features: [
      { key: 'view_compliance_dashboard', display: 'View Compliance Dashboard' },
      { key: 'export_reports',            display: 'Export Reports (PDF/CSV)' },
      { key: 'view_trainee_progress',     display: 'View Individual Trainee Progress' },
      { key: 'view_site_level_analytics', display: 'View Site-Level Analytics' },
    ],
  },
  {
    label: 'System Configuration',
    features: [
      { key: 'manage_rbac_settings',       display: 'Manage RBAC Settings' },
      { key: 'configure_site_master_data',  display: 'Configure Site Master Data' },
      { key: 'view_audit_logs',            display: 'View Audit Logs' },
      { key: 'manage_system_settings',     display: 'Manage System Settings' },
    ],
  },
]

const ALL_FEATURE_KEYS = SECTIONS.flatMap(s => s.features.map(f => f.key))

const ROLES = [
  { key: 'super_admin', label: 'SUPER_ADMIN', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  { key: 'lms_admin',   label: 'LMS_ADMIN',   color: '#3B82F6', bg: 'rgba(59,130,246,0.12)' },
  { key: 'trainer',     label: 'TRAINER',      color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  { key: 'trainee',     label: 'TRAINEE',      color: '#A855F7', bg: 'rgba(168,85,247,0.12)' },
]

/* hardcoded defaults matching the spec */
const DEFAULT_PERMS = {
  upload_content:              { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  edit_content_metadata:       { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  delete_content:              { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  toggle_content_lock:         { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  set_prestudy_release_window: { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  manage_content_versions:     { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  assign_category_tags:        { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  set_copyright_expiry_date:   { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  view_knowledge_base_library: { super_admin: true, lms_admin: true,  trainer: true,  trainee: true  },
  view_watermarked_content:    { super_admin: true, lms_admin: true,  trainer: true,  trainee: true  },
  create_new_user:             { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  edit_user_profile:           { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  deactivate_user_account:     { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  bulk_upload_users:           { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  assign_roles:                { super_admin: true, lms_admin: false, trainer: false, trainee: false },
  view_all_users:              { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  view_compliance_dashboard:   { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  export_reports:              { super_admin: true, lms_admin: true,  trainer: true,  trainee: false },
  view_trainee_progress:       { super_admin: true, lms_admin: true,  trainer: true,  trainee: true  },
  view_site_level_analytics:   { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  manage_rbac_settings:        { super_admin: true, lms_admin: false, trainer: false, trainee: false },
  configure_site_master_data:  { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  view_audit_logs:             { super_admin: true, lms_admin: true,  trainer: false, trainee: false },
  manage_system_settings:      { super_admin: true, lms_admin: false, trainer: false, trainee: false },
}

/* ──────────────────── helpers ──────────────────── */

function buildStateFromApiResponse(perms) {
  const state = {}
  for (const p of perms) {
    state[p.feature_key] = {
      super_admin: p.super_admin ?? true,
      lms_admin: p.lms_admin,
      trainer: p.trainer,
      trainee: p.trainee,
    }
  }
  return state
}

function stateToApiPayload(state) {
  return Object.entries(state).map(([feature_key, roles]) => ({
    feature_key,
    super_admin: roles.super_admin,
    lms_admin: roles.lms_admin,
    trainer: roles.trainer,
    trainee: roles.trainee,
  }))
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

/* ──────────────────── toggle switch ──────────────────── */

function ToggleSwitch({ checked, disabled, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        width: 40,
        height: 22,
        borderRadius: 11,
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        background: checked
          ? disabled ? '#1E3A5F' : '#3B82F6'
          : '#334155',
        transition: 'background 0.25s',
        opacity: disabled ? 0.55 : 1,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: checked ? 20 : 2,
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: checked
            ? disabled ? '#93C5FD' : '#fff'
            : '#64748B',
          transition: 'left 0.25s, background 0.25s',
          boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
        }}
      />
      {disabled && (
        <svg
          width="10" height="10" viewBox="0 0 24 24" fill="none"
          stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
          style={{ position: 'absolute', left: 6, top: 6 }}
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      )}
    </button>
  )
}

/* ──────────────────── toast ──────────────────── */

function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3200)
    return () => clearTimeout(t)
  }, [onClose])

  const bg = type === 'success'
    ? 'linear-gradient(135deg, #065F46, #047857)'
    : 'linear-gradient(135deg, #7F1D1D, #991B1B)'
  const icon = type === 'success' ? '✓' : '✕'

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 10000,
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '14px 20px', borderRadius: 10,
      background: bg, color: '#fff',
      fontFamily: 'Manrope, system-ui, sans-serif',
      fontSize: '0.9rem', fontWeight: 600,
      boxShadow: '0 8px 32px rgba(0,0,0,0.45)',
      animation: 'rbac-toast-in 0.35s ease',
    }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 24, height: 24, borderRadius: '50%',
        background: 'rgba(255,255,255,0.2)', fontSize: 14,
      }}>{icon}</span>
      {message}
    </div>
  )
}

/* ──────────────────── component ──────────────────── */

export default function RbacSettings() {
  const { activeUser } = useAuth()

  /** Column-level granular lockout:
   *  SUPER_ADMIN → all columns editable (returns false for every role)
   *  LMS_ADMIN   → super_admin & lms_admin columns locked, trainer & trainee editable */
  const isColumnLocked = useCallback((targetRoleKey) => {
    if (activeUser?.role === 'SUPER_ADMIN') return false
    if (activeUser?.role === 'LMS_ADMIN') {
      return targetRoleKey === 'super_admin' || targetRoleKey === 'lms_admin'
    }
    return true // fallback: lock everything for unknown roles
  }, [activeUser?.role])

  const [permissions, setPermissions] = useState(() => structuredClone(DEFAULT_PERMS))
  const [savedSnapshot, setSavedSnapshot] = useState(() => structuredClone(DEFAULT_PERMS))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [hoveredRow, setHoveredRow] = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  /* fetch on mount */
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const { data } = await api.get('/rbac/permissions')
        if (cancelled) return
        if (data.permissions && data.permissions.length > 0) {
          const state = buildStateFromApiResponse(data.permissions)
          // Ensure all feature keys present
          for (const key of ALL_FEATURE_KEYS) {
            if (!state[key]) state[key] = { ...(DEFAULT_PERMS[key] || { lms_admin: false, trainer: false, trainee: false }) }
          }
          setPermissions(state)
          setSavedSnapshot(structuredClone(state))
        }
      } catch {
        // Fallback to hardcoded defaults — already set
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const isDirty = !deepEqual(permissions, savedSnapshot)

  const toggle = useCallback((featureKey, roleKey) => {
    setPermissions(prev => ({
      ...prev,
      [featureKey]: {
        ...prev[featureKey],
        [roleKey]: !prev[featureKey][roleKey],
      },
    }))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = { permissions: stateToApiPayload(permissions) }
      const { data } = await api.post('/rbac/permissions', payload)
      if (data.permissions && data.permissions.length > 0) {
        const state = buildStateFromApiResponse(data.permissions)
        for (const key of ALL_FEATURE_KEYS) {
          if (!state[key]) state[key] = { ...(DEFAULT_PERMS[key] || { lms_admin: false, trainer: false, trainee: false }) }
        }
        setPermissions(state)
        setSavedSnapshot(structuredClone(state))
      } else {
        setSavedSnapshot(structuredClone(permissions))
      }
      setToast({ message: 'Permissions saved successfully', type: 'success' })
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear()
        window.location.href = '/login'
        return
      }
      setToast({ message: 'Save failed — please try again', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  /* ──── render ──── */

  let rowIndex = 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: '#f5f7f8', fontFamily: 'Manrope, system-ui, sans-serif' }}>
      <style>{`
        @keyframes rbac-toast-in {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes rbac-pulse {
          0%, 100% { opacity: 0.4; }
          50%      { opacity: 0.7; }
        }
        .rbac-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .rbac-table thead th { position: sticky; top: 0; z-index: 2; }

        @media (max-width: 768px) {
          .rbac-desktop { display: none !important; }
          .rbac-mobile  { display: block !important; }
        }
        @media (min-width: 769px) {
          .rbac-desktop { display: block !important; }
          .rbac-mobile  { display: none !important; }
        }
      `}</style>

      {/* header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: '#f5f7f8' }}>RBAC Settings</h2>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '0.9rem' }}>
            Manage feature-level permissions for each organizational role.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isDirty && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 8,
              background: 'rgba(245,158,11,0.12)', color: '#F59E0B',
              fontSize: '0.78rem', fontWeight: 600,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#F59E0B' }} />
              Unsaved changes
            </span>
          )}
        </div>
      </header>

      {/* table container */}
      <div style={{
        flex: 1, background: '#121826', borderRadius: 12,
        border: '1px solid #1e293b', overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
      }}>
        {loading ? (
          <div style={{ padding: 32 }}>
            {[1,2,3,4,5].map(i => (
              <div key={i} style={{
                height: 44, marginBottom: 4, borderRadius: 8,
                background: '#1e293b',
                animation: 'rbac-pulse 1.5s infinite',
                animationDelay: `${i * 0.15}s`,
              }} />
            ))}
          </div>
        ) : (
          <>
            {/* ── DESKTOP TABLE ── */}
            <div className="rbac-desktop" style={{ overflowY: 'auto', flex: 1 }}>
              <table className="rbac-table">
                <thead>
                  <tr style={{ background: '#0B111E', borderBottom: '1px solid #1e293b' }}>
                    <th style={{
                      padding: '16px 24px', textAlign: 'left',
                      color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase',
                      letterSpacing: '0.05em', fontWeight: 600, width: '36%',
                      background: '#0B111E',
                    }}>
                      Feature
                    </th>
                    {ROLES.map(role => (
                      <th key={role.key} style={{
                        padding: '16px 12px', textAlign: 'center',
                        background: '#0B111E', width: '16%',
                      }}>
                        <span style={{
                          display: 'inline-block', padding: '5px 12px',
                          borderRadius: 20, fontSize: '0.72rem', fontWeight: 700,
                          color: role.color, background: role.bg,
                          letterSpacing: '0.04em',
                        }}>
                          {role.label}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SECTIONS.map(section => {
                    const rows = []
                    /* section divider */
                    rows.push(
                      <tr key={`sec-${section.label}`}>
                        <td colSpan={5} style={{
                          padding: '18px 24px 8px',
                          color: '#64748B', fontSize: '0.68rem', fontWeight: 700,
                          textTransform: 'uppercase', letterSpacing: '0.08em',
                          borderBottom: '1px solid #1e293b',
                          background: '#0B0F19',
                        }}>
                          {section.label}
                        </td>
                      </tr>
                    )
                    /* feature rows */
                    for (const feature of section.features) {
                      const idx = rowIndex++
                      const isHovered = hoveredRow === feature.key
                      const altBg = idx % 2 === 0 ? '#0B111E' : '#0D1526'
                      rows.push(
                        <tr
                          key={feature.key}
                          onMouseEnter={() => setHoveredRow(feature.key)}
                          onMouseLeave={() => setHoveredRow(null)}
                          style={{
                            background: altBg,
                            borderBottom: '1px solid rgba(30,41,59,0.5)',
                            borderLeft: isHovered ? '3px solid #3B82F6' : '3px solid transparent',
                            transition: 'border-left 0.2s',
                          }}
                        >
                          <td style={{
                            padding: '14px 24px', fontSize: '0.9rem',
                            fontWeight: 500, color: '#E2E8F0',
                          }}>
                            {feature.display}
                          </td>
                          {/* SUPER_ADMIN */}
                          <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                            <ToggleSwitch 
                              checked={permissions[feature.key]?.super_admin ?? true} 
                              disabled={isColumnLocked('super_admin')}
                              onChange={() => toggle(feature.key, 'super_admin')} 
                            />
                          </td>
                          {/* LMS_ADMIN */}
                          <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                            <ToggleSwitch
                              checked={permissions[feature.key]?.lms_admin ?? false}
                              disabled={isColumnLocked('lms_admin')}
                              onChange={() => toggle(feature.key, 'lms_admin')}
                            />
                          </td>
                          {/* TRAINER */}
                          <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                            <ToggleSwitch
                              checked={permissions[feature.key]?.trainer ?? false}
                              disabled={isColumnLocked('trainer')}
                              onChange={() => toggle(feature.key, 'trainer')}
                            />
                          </td>
                          {/* TRAINEE */}
                          <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                            <ToggleSwitch
                              checked={permissions[feature.key]?.trainee ?? false}
                              disabled={isColumnLocked('trainee')}
                              onChange={() => toggle(feature.key, 'trainee')}
                            />
                          </td>
                        </tr>
                      )
                    }
                    return rows
                  })}
                </tbody>
              </table>
            </div>

            {/* ── MOBILE CARD LAYOUT ── */}
            <div className="rbac-mobile" style={{ overflowY: 'auto', flex: 1, padding: 16 }}>
              {SECTIONS.map(section => (
                <div key={section.label} style={{ marginBottom: 24 }}>
                  <div style={{
                    padding: '12px 0 8px', color: '#64748B', fontSize: '0.68rem',
                    fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                    borderBottom: '1px solid #1e293b', marginBottom: 12,
                  }}>
                    {section.label}
                  </div>
                  {section.features.map(feature => (
                    <div key={feature.key} style={{
                      background: '#0D1526', border: '1px solid #1e293b',
                      borderRadius: 10, padding: 16, marginBottom: 10,
                    }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#E2E8F0', marginBottom: 14 }}>
                        {feature.display}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {ROLES.map(role => {
                          const roleField = role.key
                          const val = permissions[feature.key]?.[roleField] ?? (role.key === 'super_admin')
                          return (
                            <div key={role.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{
                                display: 'inline-block', padding: '3px 10px',
                                borderRadius: 14, fontSize: '0.7rem', fontWeight: 700,
                                color: role.color, background: role.bg,
                              }}>
                                {role.label}
                              </span>
                              <ToggleSwitch
                                checked={val}
                                disabled={isColumnLocked(roleField)}
                                onChange={() => toggle(feature.key, roleField)}
                              />
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* save button bar */}
      {!loading && (
        <div style={{ marginTop: 16 }}>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: '100%', padding: '14px 0',
              borderRadius: 10, border: 'none',
              background: isDirty
                ? 'linear-gradient(135deg, #2563EB, #3B82F6)'
                : '#1E3A5F',
              color: '#fff', fontSize: '0.95rem', fontWeight: 700,
              cursor: saving ? 'wait' : 'pointer',
              transition: 'background 0.3s, transform 0.15s',
              letterSpacing: '0.02em',
              boxShadow: isDirty ? '0 4px 20px rgba(59,130,246,0.3)' : 'none',
            }}
            onMouseOver={e => { if (!saving) e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)' }}
          >
            {saving ? 'Saving…' : isDirty ? '● Save Permissions' : 'Save Permissions'}
          </button>
        </div>
      )}

      {/* toast */}
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  )
}
