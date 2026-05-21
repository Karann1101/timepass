import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import ContentUploadModal from '../content/ContentUploadModal'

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
  const [contentList, setContentList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [locks, setLocks] = useState({})
  
  const fetchContent = async () => {
    setLoading(true)
    setError(null)
    try {
      const token = localStorage.getItem('lms_access_token') || localStorage.getItem('token') || ''
      const res = await fetch('http://localhost:8000/api/content', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!res.ok) throw new Error('Failed to load digital repository')
      
      const data = await res.json()
      const fetchedItems = data.items || []
      setContentList(fetchedItems)
      
      const initialLocks = {}
      fetchedItems.forEach(item => {
        initialLocks[item.id] = !item.is_locked
      })
      setLocks(initialLocks)
      
    } catch (err) {
      setError(err.message || 'Failed to load digital repository')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContent()
  }, [])

  const toggleLock = async (contentId) => {
    try {
      const token = localStorage.getItem('lms_access_token') || localStorage.getItem('token') || ''
      const res = await fetch(`http://localhost:8000/api/content/${contentId}/lock`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!res.ok) throw new Error('Failed to toggle lock')
      const data = await res.json()
      setLocks(prev => ({ ...prev, [contentId]: !data.is_locked }))
    } catch (err) {
      alert(err.message)
    }
  }

  const deleteContent = async (contentId) => {
    if (!window.confirm("Are you sure you want to permanently delete this asset?")) return;
    try {
      const token = localStorage.getItem('lms_access_token') || localStorage.getItem('token') || ''
      const res = await fetch(`http://localhost:8000/api/content/${contentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!res.ok) throw new Error('Failed to delete asset')
      await fetchContent()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: '#f5f7f8' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: '#f5f7f8' }}>Digital Content Repository</h2>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '0.9rem' }}>Manage organizational knowledge assets, versions, and release schedules.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={fetchContent} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#1e293b', color: '#f5f7f8', border: '1px solid #334155', padding: '10px 16px', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            Refresh
          </button>
          <button onClick={() => setIsUploadModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#00aeef', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Upload New Asset
          </button>
        </div>
      </header>

      <div style={{ flex: 1, background: '#121826', borderRadius: 12, border: '1px solid #1e293b', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>Loading repository...</div>
        ) : error ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#ef4444' }}>{error}</div>
        ) : contentList.length === 0 ? (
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
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Security</th>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Copyright Validity</th>
                  <th style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, textAlign: 'right' }}>Operational Live Control</th>
                </tr>
              </thead>
              <tbody>
                {contentList.map(item => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #1e293b' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 8, background: '#1e293b' }}>
                          <FileIcon type={item.file_type?.toUpperCase()} />
                        </div>
                        <div>
                          <p style={{ margin: 0, fontWeight: 500, color: '#f5f7f8' }}>{item.title}</p>
                          <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>{item.file_type?.toUpperCase()}</p>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px', color: '#f5f7f8' }}>
                      <span style={{ padding: '4px 8px', borderRadius: 6, background: '#1e293b', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                        v{item.version}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {item.is_watermarked ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#10b981', fontSize: '0.85rem', fontWeight: 600 }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                            <path d="M9 12l2 2 4-4"/>
                          </svg>
                          Watermarked
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 500 }}>
                          Standard
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {item.copyright_validity ? (
                        <span style={{ color: '#f5f7f8', fontSize: '0.9rem' }}>{new Date(item.copyright_validity).toLocaleDateString()}</span>
                      ) : (
                        <span style={{ padding: '4px 8px', borderRadius: 4, background: '#1e293b', color: '#94a3b8', fontSize: '0.8rem' }}>Never Expires</span>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: '0.8rem', color: locks[item.id] ? '#00aeef' : '#475569', fontWeight: 600 }}>
                          {locks[item.id] ? 'Released' : 'Locked'}
                        </span>
                        <button
                          onClick={() => toggleLock(item.id)}
                          style={{
                            position: 'relative',
                            display: 'inline-flex',
                            alignItems: 'center',
                            width: 44,
                            height: 24,
                            borderRadius: 12,
                            background: locks[item.id] ? '#00aeef' : '#475569',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'background 0.3s'
                          }}
                          aria-label="Toggle Timed Release Lock"
                        >
                          <span
                            style={{
                              position: 'absolute',
                              left: locks[item.id] ? 22 : 2,
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              background: '#fff',
                              transition: 'left 0.3s',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                            }}
                          />
                        </button>
                        <button
                          onClick={() => deleteContent(item.id)}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 4, display: 'flex' }}
                          title="Delete Asset"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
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
      <ContentUploadModal
        open={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadSuccess={fetchContent}
      />
    </div>
  )
}
