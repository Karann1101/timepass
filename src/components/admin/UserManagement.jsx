import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import './user-management.css'

// Role hierarchy weight — lower number = higher authority
const ROLE_WEIGHT = { SUPER_ADMIN: 0, LMS_ADMIN: 1, TRAINER: 2, TRAINEE: 3 }

// High-contrast badges: crimson/ruby for SUPER_ADMIN, royal blue for LMS_ADMIN
const ROLE_BADGE = {
  SUPER_ADMIN: 'um-badge--crimson',
  LMS_ADMIN: 'um-badge--royal-blue',
  TRAINER: 'um-badge--green',
  TRAINEE: 'um-badge--purple',
}
const AVATAR_COLORS = ['#3B82F6','#8B5CF6','#EC4899','#F59E0B','#10B981','#06B6D4']
function avatarColor(name) { let h=0; for(let i=0;i<name.length;i++) h=name.charCodeAt(i)+((h<<5)-h); return AVATAR_COLORS[Math.abs(h)%AVATAR_COLORS.length] }
function initials(n) { const p=n.trim().split(/\s+/); return p.length>1 ? (p[0][0]+p[p.length-1][0]).toUpperCase() : n.slice(0,2).toUpperCase() }

function Toast({message,type,onClose}){
  useEffect(()=>{const t=setTimeout(onClose,3200);return()=>clearTimeout(t)},[onClose])
  return <div className={`um-toast ${type==='success'?'um-toast--ok':'um-toast--err'}`}>{message}</div>
}

const MOCK_USERS = [
  {id:1,employee_id:'EMP-0001',email:'admin@lms.local',full_name:'System Admin',role:'SUPER_ADMIN',site_id:1,is_active:true},
  {id:2,employee_id:'EMP-0002',email:'lms.admin@lms.local',full_name:'Jane Cooper',role:'LMS_ADMIN',site_id:1,is_active:true},
  {id:3,employee_id:'EMP-0003',email:'trainer1@lms.local',full_name:'Robert Fox',role:'TRAINER',site_id:1,is_active:true},
  {id:4,employee_id:'EMP-0004',email:'trainee1@lms.local',full_name:'Sarah Wilson',role:'TRAINEE',site_id:1,is_active:true},
]

export default function UserManagement() {
  const { activeUser } = useAuth()
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [sites, setSites] = useState([])
  const [toast, setToast] = useState(null)

  // right panel
  const [panelMode, setPanelMode] = useState('detail') // 'detail' | 'bulk'
  const [selectedUser, setSelectedUser] = useState(null)
  const [isNewUser, setIsNewUser] = useState(false)
  const [form, setForm] = useState({full_name:'',employee_id:'',email:'',password:'',role:'TRAINEE',site_id:'',is_active:true})
  const [formSaving, setFormSaving] = useState(false)

  // bulk
  const [csvRows, setCsvRows] = useState(null)
  const [csvErrors, setCsvErrors] = useState([])
  const [bulkUploading, setBulkUploading] = useState(false)
  const [bulkDone, setBulkDone] = useState(false)
  const fileRef = useRef(null)

  const PAGE_SIZE = 10

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, page_size: PAGE_SIZE }
      if (roleFilter) params.role = roleFilter
      if (search) params.search = search
      const { data } = await api.get('/users', { params })
      setUsers(data.users || [])
      setTotal(data.total || 0)
    } catch (err) {
      if (err.response?.status === 401) { localStorage.clear(); window.location.href='/login'; return }
      setUsers(MOCK_USERS); setTotal(MOCK_USERS.length)
    } finally { setLoading(false) }
  }, [page, roleFilter, search])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  useEffect(() => {
    async function loadSites() {
      try { const { data } = await api.get('/users/sites'); setSites(data || []) }
      catch { setSites([{ id: 1, name: 'Default Site' }]) }
    }
    loadSites()
  }, [])

  const selectUser = (u) => {
    setPanelMode('detail'); setIsNewUser(false); setSelectedUser(u)
    setForm({ full_name:u.full_name, employee_id:u.employee_id, email:u.email, password:'', role:u.role, site_id:u.site_id||'', is_active:u.is_active })
  }

  const startNewUser = () => {
    setPanelMode('detail'); setIsNewUser(true); setSelectedUser(null)
    setForm({ full_name:'', employee_id:'', email:'', password:'', role:'TRAINEE', site_id:'', is_active:true })
  }

  const handleFormChange = (field, val) => setForm(p => ({ ...p, [field]: val }))

  const handleSaveUser = async () => {
    setFormSaving(true)
    try {
      if (isNewUser) {
        const payload = { ...form, site_id: form.site_id ? Number(form.site_id) : null }
        await api.post('/users', payload)
        setToast({ message: 'User created successfully', type: 'success' })
      } else {
        const payload = { full_name: form.full_name, email: form.email, role: form.role, site_id: form.site_id ? Number(form.site_id) : null }
        if (form.is_active !== undefined) payload.is_active = form.is_active
        await api.put(`/users/${selectedUser.id}`, payload)
        setToast({ message: 'User updated successfully', type: 'success' })
      }
      fetchUsers(); setSelectedUser(null); setIsNewUser(false)
    } catch (err) {
      if (err.response?.status === 401) { localStorage.clear(); window.location.href='/login'; return }
      setToast({ message: err.response?.data?.detail || 'Save failed', type: 'error' })
    } finally { setFormSaving(false) }
  }

  // CSV parsing
  const parseCSV = (text) => {
    const lines = text.trim().split('\n').map(l => l.split(',').map(c => c.trim().replace(/^"|"$/g, '')))
    if (lines.length < 2) return []
    const headers = lines[0].map(h => h.toLowerCase().replace(/\s+/g, '_'))
    return lines.slice(1).filter(r => r.length >= headers.length).map(row => {
      const obj = {}; headers.forEach((h, i) => { obj[h] = row[i] }); return obj
    })
  }

  const handleFile = (e) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const rows = parseCSV(ev.target.result)
      const errors = []
      rows.forEach((r, i) => {
        const errs = []
        if (!r.full_name) errs.push('Missing full_name')
        if (!r.employee_id || !/^EMP-\d{4,}$/i.test(r.employee_id.toUpperCase())) errs.push('Invalid EMP-ID format')
        if (!r.email || !r.email.includes('@')) errs.push('Invalid email')
        if (!r.role || !['SUPER_ADMIN','LMS_ADMIN','TRAINER','TRAINEE'].includes(r.role.toUpperCase())) errs.push('Invalid role')
        if (!r.password || r.password.length < 6) errs.push('Password too short (min 6)')
        errors.push(errs)
      })
      setCsvRows(rows); setCsvErrors(errors); setBulkDone(false)
    }
    reader.readAsText(file)
  }

  const validCount = csvRows ? csvErrors.filter(e => e.length === 0).length : 0
  const errCount = csvRows ? csvErrors.filter(e => e.length > 0).length : 0

  const handleBulkUpload = async () => {
    if (!csvRows) return
    setBulkUploading(true)
    const validUsers = csvRows.filter((_, i) => csvErrors[i].length === 0).map(r => ({
      full_name: r.full_name, employee_id: r.employee_id.toUpperCase(),
      email: r.email, password: r.password || 'Default@123',
      role: r.role.toUpperCase(), site_id: r.site_id ? Number(r.site_id) : null,
    }))
    try {
      const { data } = await api.post('/users/bulk', { users: validUsers })
      setToast({ message: `${data.total_created} users created successfully`, type: 'success' })
      setBulkDone(true); fetchUsers()
    } catch (err) {
      if (err.response?.status === 401) { localStorage.clear(); window.location.href='/login'; return }
      setToast({ message: 'Bulk upload failed', type: 'error' })
    } finally { setBulkUploading(false) }
  }

  const downloadTemplate = () => {
    const csv = 'full_name,employee_id,email,role,site_id,password\nJohn Doe,EMP-1001,john@example.com,TRAINEE,1,SecurePass1\nJane Smith,EMP-1002,jane@example.com,TRAINER,1,SecurePass2\n'
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href=url; a.download='user_template.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="um-wrap">
      {/* LEFT PANEL — ROSTER */}
      <div className="um-left">
        <header style={{marginBottom:16}}>
          <h2 style={{margin:0,fontSize:'1.5rem',fontWeight:600}}>User Management</h2>
          <p style={{margin:'4px 0 0',color:'#94a3b8',fontSize:'.9rem'}}>Employee roster registry and onboarding portal.</p>
        </header>

        <div className="um-card" style={{flex:1,display:'flex',flexDirection:'column'}}>
          <div className="um-toolbar">
            <input className="um-search" placeholder="Search by name or EMP-ID…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} />
            <select className="um-select" value={roleFilter} onChange={e=>{setRoleFilter(e.target.value);setPage(1)}}>
              <option value="">All Roles</option>
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="LMS_ADMIN">LMS Admin</option>
              <option value="TRAINER">Trainer</option>
              <option value="TRAINEE">Trainee</option>
            </select>
            <button className="um-btn um-btn--primary" onClick={startNewUser}>+ Add User</button>
            <button className="um-btn um-btn--ghost" onClick={()=>{setPanelMode('bulk');setCsvRows(null);setCsvErrors([]);setBulkDone(false)}}>Bulk Upload</button>
          </div>

          <div style={{flex:1,overflowY:'auto'}}>
            {loading ? (
              <div style={{padding:16}}>{[1,2,3].map(i=><div key={i} className="um-skel" style={{animationDelay:`${i*.15}s`}}/>)}</div>
            ) : users.length === 0 ? (
              <div className="um-empty">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{marginBottom:12,opacity:.4}}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                <p style={{margin:0,fontSize:'1.05rem'}}>No users found.</p>
                <p style={{margin:'4px 0',fontSize:'.85rem'}}>Add your first employee to get started.</p>
              </div>
            ) : (
              <table className="um-table">
                <thead><tr>
                  <th style={{width:44}}></th><th>Full Name</th><th>EMP-ID</th><th>Role</th><th>Site</th><th>Status</th><th style={{width:80}}>Actions</th>
                </tr></thead>
                <tbody>
                  {[...users]
                    .sort((a, b) => (ROLE_WEIGHT[a.role] ?? 99) - (ROLE_WEIGHT[b.role] ?? 99))
                    .map(u => {
                      const isLmsAdmin = activeUser?.role === 'LMS_ADMIN'
                      const isTargetHigherOrEqual = u.role === 'SUPER_ADMIN' || u.role === 'LMS_ADMIN'
                      const isRowLocked = isLmsAdmin && isTargetHigherOrEqual

                      return (
                        <tr key={u.id} onClick={()=>!isRowLocked && selectUser(u)} style={{cursor: isRowLocked ? 'not-allowed' : 'pointer', opacity: isRowLocked ? 0.6 : 1}}>
                          <td><div className="um-avatar" style={{background:avatarColor(u.full_name),color:'#fff'}}>{initials(u.full_name)}</div></td>
                          <td style={{fontWeight:500}}>{u.full_name}</td>
                          <td><span style={{fontFamily:'monospace',fontSize:'.82rem',color:'#94a3b8'}}>{u.employee_id}</span></td>
                          <td><span className={`um-badge ${ROLE_BADGE[u.role]||''}`}>{u.role}</span></td>
                          <td style={{color:'#94a3b8',fontSize:'.85rem'}}>{sites.find(s=>s.id===u.site_id)?.name || u.site_id || '—'}</td>
                          <td><span className="um-status"><span className={`um-dot ${u.is_active!==false?'um-dot--active':'um-dot--inactive'}`}/>{u.is_active!==false?'Active':'Inactive'}</span></td>
                          <td>
                            {!isRowLocked ? (
                              <button className="um-btn um-btn--ghost um-btn--small" onClick={e=>{e.stopPropagation();selectUser(u)}} title="Edit">✎</button>
                            ) : (
                              <span style={{ fontSize: '.8rem', color: '#64748b' }}>Locked</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            )}
          </div>

          {!loading && users.length > 0 && (
            <div className="um-pager">
              <span>Showing {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,total)} of {total}</span>
              <div style={{display:'flex',gap:6}}>
                <button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
                <button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}>Next →</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="um-right">
        <div className={`um-card um-card--elevated`} style={{height:'100%',display:'flex',flexDirection:'column'}}>
          {panelMode === 'detail' ? (
            <>
              <div className="um-panel-hdr">
                <h3 className="um-panel-title">{isNewUser ? 'New User' : selectedUser ? 'Edit User' : 'User Details'}</h3>
                {(selectedUser || isNewUser) && (
                  <button className="um-btn um-btn--ghost um-btn--small" onClick={()=>{setSelectedUser(null);setIsNewUser(false)}}>✕</button>
                )}
              </div>
              {!selectedUser && !isNewUser ? (
                <div className="um-empty"><p style={{fontSize:'.9rem'}}>Select a user from the roster or click <strong>+ Add User</strong></p></div>
              ) : (
                <div className="um-form" style={{flex:1,overflowY:'auto'}}>
                  <div className="um-field"><label>Full Name</label><input value={form.full_name} onChange={e=>handleFormChange('full_name',e.target.value)} placeholder="e.g. John Doe"/></div>
                  <div className="um-field"><label>Employee ID</label><input value={form.employee_id} onChange={e=>handleFormChange('employee_id',e.target.value)} placeholder="EMP-1234" disabled={!isNewUser}/></div>
                  <div className="um-field"><label>Email</label><input type="email" value={form.email} onChange={e=>handleFormChange('email',e.target.value)} placeholder="john@example.com"/></div>
                  {isNewUser && <div className="um-field"><label>Password</label><input type="password" value={form.password} onChange={e=>handleFormChange('password',e.target.value)} placeholder="Min. 6 characters"/></div>}
                  <div className="um-field">
                    <label>Role</label>
                    {/* Options sorted by hierarchy: SUPER_ADMIN → LMS_ADMIN → TRAINER → TRAINEE */}
                    <select value={form.role} onChange={e=>handleFormChange('role',e.target.value)}>
                      <option value="SUPER_ADMIN">Super Admin</option>
                      <option value="LMS_ADMIN">LMS Admin</option>
                      <option value="TRAINER">Trainer</option>
                      <option value="TRAINEE">Trainee</option>
                    </select>
                  </div>
                  <div className="um-field">
                    <label>Site Assignment</label>
                    <select value={form.site_id} onChange={e=>handleFormChange('site_id',e.target.value)}>
                      <option value="">— None —</option>
                      {sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div style={{display:'flex',gap:10,marginTop:8}}>
                    <button className="um-btn um-btn--primary" style={{flex:1}} disabled={formSaving} onClick={handleSaveUser}>{formSaving ? 'Saving…' : 'Save Changes'}</button>
                    <button className="um-btn um-btn--ghost" onClick={()=>{setSelectedUser(null);setIsNewUser(false)}}>Cancel</button>
                  </div>
                  {selectedUser && !isNewUser && (
                    <div className="um-info">
                      <div className="um-info-card"><div className="um-info-val">{selectedUser.id}</div><div className="um-info-lbl">User ID</div></div>
                      <div className="um-info-card"><div className="um-info-val">{selectedUser.role}</div><div className="um-info-lbl">Current Role</div></div>
                      <div className="um-info-card"><div className="um-info-val">{selectedUser.is_active!==false?'Active':'Inactive'}</div><div className="um-info-lbl">Status</div></div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            /* BULK UPLOAD MODE */
            <>
              <div className="um-panel-hdr">
                <h3 className="um-panel-title">Bulk User Onboarding</h3>
                <button className="um-btn um-btn--ghost um-btn--small" onClick={()=>setPanelMode('detail')}>✕</button>
              </div>
              <div style={{flex:1,overflowY:'auto',padding:20,display:'flex',flexDirection:'column',gap:20}}>
                {/* Step 1 — template */}
                <div>
                  <p style={{margin:'0 0 8px',fontSize:'.82rem',fontWeight:600,color:'#64748b',textTransform:'uppercase',letterSpacing:'.04em'}}>Step 1 — Download Template</p>
                  <button className="um-btn um-btn--primary" onClick={downloadTemplate}>⬇ Download CSV Template</button>
                  <table className="um-preview-table" style={{marginTop:12}}>
                    <thead><tr><th>full_name</th><th>employee_id</th><th>email</th><th>role</th><th>site_id</th></tr></thead>
                    <tbody>
                      <tr><td>John Doe</td><td>EMP-1001</td><td>john@ex.com</td><td>TRAINEE</td><td>1</td></tr>
                      <tr><td>Jane Smith</td><td>EMP-1002</td><td>jane@ex.com</td><td>TRAINER</td><td>1</td></tr>
                    </tbody>
                  </table>
                </div>
                {/* Step 2 — drop zone */}
                <div>
                  <p style={{margin:'0 0 8px',fontSize:'.82rem',fontWeight:600,color:'#64748b',textTransform:'uppercase',letterSpacing:'.04em'}}>Step 2 — Upload CSV File</p>
                  <div className="um-dropzone" onClick={()=>fileRef.current?.click()}
                    onDragOver={e=>{e.preventDefault();e.currentTarget.classList.add('um-dropzone--active')}}
                    onDragLeave={e=>e.currentTarget.classList.remove('um-dropzone--active')}
                    onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('um-dropzone--active');const f=e.dataTransfer.files[0];if(f){const dt=new DataTransfer();dt.items.add(f);fileRef.current.files=dt.files;handleFile({target:{files:[f]}})}}}>
                    <input ref={fileRef} type="file" accept=".csv" onChange={handleFile}/>
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5" style={{marginBottom:8}}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <p style={{margin:0,color:'#94a3b8',fontSize:'.88rem'}}>Drag & drop CSV here</p>
                    <p style={{margin:'4px 0 0',color:'#475569',fontSize:'.78rem'}}>or click to browse (max 500 rows)</p>
                  </div>
                </div>
                {/* Step 3 — validation preview */}
                {csvRows && csvRows.length > 0 && (
                  <div>
                    <p style={{margin:'0 0 8px',fontSize:'.82rem',fontWeight:600,color:'#64748b',textTransform:'uppercase',letterSpacing:'.04em'}}>Step 3 — Validation Preview</p>
                    <p style={{fontSize:'.85rem',margin:'0 0 8px'}}>
                      <span style={{color:'#10B981',fontWeight:600}}>{validCount} valid</span>
                      {errCount > 0 && <> / <span style={{color:'#EF4444',fontWeight:600}}>{errCount} errors</span></>}
                      <span style={{color:'#94a3b8'}}> — {errCount>0?'fix errors before uploading':'ready to upload'}</span>
                    </p>
                    <div style={{maxHeight:200,overflowY:'auto'}}>
                      <table className="um-preview-table">
                        <thead><tr><th>#</th><th>Name</th><th>EMP-ID</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
                        <tbody>
                          {csvRows.slice(0,20).map((r,i) => (
                            <tr key={i} className={csvErrors[i]?.length>0?'um-row-err':'um-row-ok'}>
                              <td>{i+1}</td><td>{r.full_name||'—'}</td><td>{r.employee_id||'—'}</td><td>{r.email||'—'}</td><td>{r.role||'—'}</td>
                              <td>{csvErrors[i]?.length>0?<span style={{color:'#EF4444',fontSize:'.75rem'}}>{csvErrors[i].join('; ')}</span>:<span style={{color:'#10B981',fontSize:'.75rem'}}>✓ Valid</span>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                {/* Step 4 — submit */}
                {csvRows && validCount > 0 && !bulkDone && (
                  <div>
                    <button className="um-btn um-btn--green" style={{width:'100%',justifyContent:'center',padding:'12px 0'}} disabled={bulkUploading||errCount>0} onClick={handleBulkUpload}>
                      {bulkUploading ? 'Uploading…' : `Upload ${validCount} Valid Users`}
                    </button>
                    {bulkUploading && <div className="um-progress"><div className="um-progress-bar" style={{width:'100%'}}/></div>}
                  </div>
                )}
                {bulkDone && <p style={{color:'#10B981',fontWeight:600,textAlign:'center'}}>✓ Bulk upload complete! Roster has been refreshed.</p>}
              </div>
            </>
          )}
        </div>
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={()=>setToast(null)}/>}
    </div>
  )
}
