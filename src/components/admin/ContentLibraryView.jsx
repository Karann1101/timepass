import { useEffect, useState } from 'react'
import { api } from '../../api/client'

function FileIcon({ type }) {
  if (type === 'VIDEO') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="23 7 16 12 23 17 23 7"/>
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
      </svg>
    )
  }
  if (type === 'AUDIO') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l12-2v13"/>
        <circle cx="6" cy="18" r="3"/>
        <circle cx="18" cy="16" r="3"/>
      </svg>
    )
  }
  if (type === 'PDF') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10 9 9 9 8 9"/>
      </svg>
    )
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
    </svg>
  )
}

export default function ContentLibraryView() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Local state to mock toggle action if no endpoint provides the schedule ID directly in this payload
  const [locks, setLocks] = useState({})

  useEffect(() => {
    async function fetchContent() {
      try {
        const { data } = await api.get('/content/knowledge-base?site_id=1')
        setItems(data.items || [])
        
        // Initialize all returned items as unlocked (which is what /knowledge-base returns by definition)
        const initialLocks = {}
        ;(data.items || []).forEach(item => {
          initialLocks[item.content_id] = true
        })
        setLocks(initialLocks)
        
      } catch (err) {
        setError('Failed to load digital repository')
      } finally {
        setLoading(false)
      }
    }
    fetchContent()
  }, [])

  const toggleLock = (contentId) => {
    setLocks(prev => ({ ...prev, [contentId]: !prev[contentId] }))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: '#f5f7f8' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: '#f5f7f8' }}>Digital Content Repository</h2>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '0.9rem' }}>Manage organizational knowledge assets, versions, and release schedules.</p>
        </div>
        <button style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#00aeef', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Upload New Asset
        </button>
      </header>

      <div style={{ flex: 1, background: '#121826', borderRadius: 12, border: '1px solid #1e293b', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>Loading repository...</div>
        ) : error ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#ef4444' }}>{error}</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 16, opacity: 0.5, margin: '0 auto', display: 'block' }}>
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
              <polyline points="13 2 13 9 20 9"/>
            </svg>
            <p style={{ margin: 0, fontSize: '1.1rem' }}>Repository is empty.</p>
            <p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>Upload a new asset to populate the knowledge base.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#0b111e', borderBottom: '1px solid #1e293b' }}>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Asset Title & Type</th>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Code Version</th>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Security Watermark</th>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Copyright Validity</th>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, textAlign: 'right' }}>Operational Live Control</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.content_id} style={{ borderBottom: '1px solid #1e293b' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 8, background: '#1e293b' }}>
                          <FileIcon type={item.content_type} />
                        </div>
                        <div>
                          <p style={{ margin: 0, fontWeight: 500, color: '#f5f7f8' }}>{item.title}</p>
                          <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>{item.content_type}</p>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px', color: '#f5f7f8' }}>
                      <span style={{ padding: '4px 8px', borderRadius: 6, background: '#1e293b', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                        v{item.version}.0
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {item.is_watermarked ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 12, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', fontSize: '0.75rem', fontWeight: 600 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} /> Active
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 12, background: 'rgba(148, 163, 184, 0.1)', color: '#94a3b8', fontSize: '0.75rem', fontWeight: 600 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#94a3b8' }} /> Inactive
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {item.expires_at ? (
                        <span style={{ color: '#f5f7f8', fontSize: '0.9rem' }}>{new Date(item.expires_at).toLocaleDateString()}</span>
                      ) : (
                        <span style={{ padding: '4px 8px', borderRadius: 4, background: '#1e293b', color: '#94a3b8', fontSize: '0.8rem' }}>Never Expires</span>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: '0.8rem', color: locks[item.content_id] ? '#10b981' : '#ef4444', fontWeight: 600 }}>
                          {locks[item.content_id] ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                        <button
                          onClick={() => toggleLock(item.content_id)}
                          style={{
                            position: 'relative',
                            display: 'inline-flex',
                            alignItems: 'center',
                            width: 44,
                            height: 24,
                            borderRadius: 12,
                            background: locks[item.content_id] ? '#10b981' : '#334155',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'background 0.3s'
                          }}
                          aria-label="Toggle Timed Release Lock"
                        >
                          <span
                            style={{
                              position: 'absolute',
                              left: locks[item.content_id] ? 22 : 2,
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              background: '#fff',
                              transition: 'left 0.3s',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                            }}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
