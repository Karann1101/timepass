import { useCallback, useEffect, useState } from 'react'
import { useTopics } from '../../hooks/useContent'

const MAX_MB = { video: 500, pdf: 50, ppt: 50, audio: 50 }

export default function ContentUploadModal({ open, onClose, onUploadSuccess, companyId = 1 }) {
  const [uploadStep, setUploadStep] = useState('SELECT_FILE')
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isWatermarked, setIsWatermarked] = useState(false)
  const [versionCode, setVersionCode] = useState(1)
  const [copyrightValidity, setCopyrightValidity] = useState('')
  const [releaseDate, setReleaseDate] = useState('')
  
  const [fileType, setFileType] = useState('pdf')
  const [language, setLanguage] = useState('en')
  const [contentTag, setContentTag] = useState('theory')
  const [topicId, setTopicId] = useState('')
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { data: topics = [] } = useTopics(companyId)

  // Reset state when opened
  useEffect(() => {
    if (open) {
      setUploadStep('SELECT_FILE')
      setFile(null)
      setProgress(0)
      setTitle('')
      setDescription('')
      setIsWatermarked(false)
      setVersionCode(1)
      setCopyrightValidity('')
      setReleaseDate('')
      setTopicId('')
      setError(null)
      setIsSubmitting(false)
    }
  }, [open])

  useEffect(() => {
    if (uploadStep === 'UPLOADING') {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval)
            setUploadStep('METADATA_FORM')
            return 100
          }
          return prev + 5 // 20 steps of 5% every 100ms = 2 seconds
        })
      }, 100)
      return () => clearInterval(interval)
    }
  }, [uploadStep])

  const detectType = useCallback((f) => {
    const name = f.name.toLowerCase()
    if (name.endsWith('.mp4') || name.endsWith('.mov')) return 'video'
    if (name.endsWith('.pdf')) return 'pdf'
    if (name.endsWith('.ppt') || name.endsWith('.pptx')) return 'ppt'
    if (name.endsWith('.mp3') || name.endsWith('.wav')) return 'audio'
    return 'pdf'
  }, [])

  const onFile = useCallback((f) => {
    if (!f) return
    const type = detectType(f)
    const limit = MAX_MB[type] * 1024 * 1024
    if (f.size > limit) {
      setError(`File exceeds ${MAX_MB[type]}MB limit for ${type}`)
      return
    }
    setError(null)
    setFile(f)
    setFileType(type)
    setTitle(f.name.replace(/\.[^.]+$/, ''))
    setUploadStep('UPLOADING')
    setProgress(0)
  }, [detectType])

  const onDrop = (e) => {
    e.preventDefault()
    onFile(e.dataTransfer.files[0])
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!file || !topicId) {
      setError('File and topic are required')
      return
    }
    setError(null)
    setIsSubmitting(true)

    const fd = new FormData()
    fd.append('file', file)
    fd.append('title', title)
    fd.append('description', description)
    fd.append('file_type', fileType)
    fd.append('language', language)
    fd.append('content_tag', contentTag)
    fd.append('topic_id', topicId)
    fd.append('company_id', String(companyId))
    fd.append('is_watermarked', String(isWatermarked))
    fd.append('version', String(versionCode))
    if (copyrightValidity) fd.append('copyright_validity', new Date(copyrightValidity).toISOString())
    if (releaseDate) fd.append('release_date', new Date(releaseDate).toISOString())

    try {
      const token = localStorage.getItem('lms_access_token') || localStorage.getItem('token') || ''
      const res = await fetch('http://localhost:8000/api/content/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: fd
      })
      
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || 'Upload failed')
      }
      
      setUploadStep('SUCCESS')
      if (onUploadSuccess) {
        onUploadSuccess()
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-surface-dark shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Upload Content</h3>
            <p className="text-sm text-slate-400">Add materials to the central repository.</p>
          </div>
          <button type="button" onClick={() => onClose(false)} className="text-slate-400 hover:text-white">✕</button>
        </div>
        
        <div className="p-6">
          {error && <div className="mb-4 rounded bg-red-900/50 p-3 text-sm text-red-200">{error}</div>}

          {uploadStep === 'SELECT_FILE' && (
            <div
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-600 bg-surface p-6 text-center"
            >
              <p className="text-sm text-slate-400 mb-4">Drag and drop your file here, or click to browse</p>
              <label className="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">
                Browse Files
                <input type="file" className="hidden" onChange={(e) => onFile(e.target.files[0])} />
              </label>
            </div>
          )}

          {uploadStep === 'UPLOADING' && (
            <div className="flex min-h-[200px] flex-col justify-center space-y-4 p-4">
              <div className="flex justify-between text-sm text-white">
                <span className="truncate pr-4">{file?.name}</span>
                <span className="text-slate-400">{progress}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-700">
                <div className="h-full bg-accent transition-all duration-100 ease-linear" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-center text-xs text-slate-400 animate-pulse">Processing file securely...</p>
            </div>
          )}

          {uploadStep === 'METADATA_FORM' && (
            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-300">Asset Title</label>
                <input
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-300">Description</label>
                <textarea
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Keep taxonomy so backend doesn't crash */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Topic</label>
                  <select
                    className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    required
                  >
                    <option value="">Select topic</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Content Tag</label>
                  <select
                    className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                    value={contentTag}
                    onChange={(e) => setContentTag(e.target.value)}
                  >
                    <option value="field_work">Field Work</option>
                    <option value="theory">Theory</option>
                    <option value="safety">Safety</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Security & Versioning</h5>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-white">Enable Dynamic Watermarking</span>
                    <span className="text-xs text-slate-400">Apply trainee ID overlay during playback</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsWatermarked(!isWatermarked)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      isWatermarked ? 'bg-accent' : 'bg-slate-700'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isWatermarked ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Version Code</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                    value={versionCode}
                    onChange={(e) => setVersionCode(parseInt(e.target.value) || 1)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Copyright Expiry Date</label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                      value={copyrightValidity}
                      onChange={(e) => setCopyrightValidity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Scheduled Release Date</label>
                    <input
                      type="datetime-local"
                      min={new Date().toISOString().slice(0, 16)}
                      className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                      value={releaseDate}
                      onChange={(e) => setReleaseDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-border pt-4">
                <button type="button" onClick={() => onClose(false)} className="px-4 py-2 text-sm text-slate-300">Cancel</button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Content'}
                </button>
              </div>
            </form>
          )}

          {uploadStep === 'SUCCESS' && (
            <div className="flex min-h-[200px] flex-col items-center justify-center space-y-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/20 text-green-400">
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h4 className="text-lg font-medium text-white">Upload Complete!</h4>
                <p className="text-sm text-slate-400">The asset has been saved and is currently locked.</p>
              </div>
              <button
                type="button"
                onClick={() => onClose(true)}
                className="mt-2 rounded-lg bg-accent px-6 py-2 text-sm font-semibold text-white hover:bg-accent/80"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
