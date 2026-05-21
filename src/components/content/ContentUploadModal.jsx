import { useCallback, useState } from 'react'
import { useTopics, useUploadContent } from '../../hooks/useContent'

const MAX_MB = { video: 500, pdf: 50, ppt: 50, audio: 50 }

/**
 * Drag-and-drop upload modal with client-side size validation before API call.
 */
export default function ContentUploadModal({ open, onClose, companyId = 1 }) {
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [fileType, setFileType] = useState('pdf')
  const [language, setLanguage] = useState('en')
  const [contentTag, setContentTag] = useState('theory')
  const [topicId, setTopicId] = useState('')
  const [error, setError] = useState(null)

  const [isWatermarked, setIsWatermarked] = useState(false)
  const [versionCode, setVersionCode] = useState(1)
  const [copyrightExpiration, setCopyrightExpiration] = useState('')

  const { data: topics = [] } = useTopics(companyId)
  const upload = useUploadContent()

  const detectType = useCallback((f) => {
    const name = f.name.toLowerCase()
    if (name.endsWith('.mp4') || name.endsWith('.mov')) return 'video'
    if (name.endsWith('.pdf')) return 'pdf'
    if (name.endsWith('.ppt') || name.endsWith('.pptx')) return 'ppt'
    if (name.endsWith('.mp3') || name.endsWith('.wav')) return 'audio'
    return 'pdf'
  }, [])

  const onFile = useCallback(
    (f) => {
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
      if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
    },
    [detectType, title],
  )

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
    if (copyrightExpiration) {
      fd.append('expires_at', new Date(copyrightExpiration).toISOString())
    }
    try {
      await upload.mutateAsync({ formData: fd, onProgress: setProgress })
      onClose(true)
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed')
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog">
      <div className="w-full max-w-4xl rounded-xl border border-border bg-surface-dark shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Upload Content</h3>
            <p className="text-sm text-slate-400">
              Add videos, presentations, or documents to the central repository.
            </p>
          </div>
          <button type="button" onClick={() => onClose(false)} className="text-slate-400 hover:text-white">
            ✕
          </button>
        </div>
        <form onSubmit={submit} className="grid gap-6 p-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-600 bg-surface p-6 text-center"
            >
              <p className="text-sm text-slate-400">mp4, mov, pdf, ppt, pptx, mp3</p>
              <label className="mt-3 cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">
                Browse Files
                <input type="file" className="hidden" onChange={(e) => onFile(e.target.files[0])} />
              </label>
            </div>
            {file && (
              <div className="rounded-lg border border-border bg-surface p-3">
                <div className="flex justify-between text-sm">
                  <span className="truncate">{file.name}</span>
                  <span className="text-slate-400">{progress}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700">
                  <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            <input
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white"
              placeholder="Content Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <textarea
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white"
              placeholder="Description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
              <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Security & Version Control
              </h5>
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white">Enable Dynamic Watermarking (Anti-Piracy)</span>
                  <span className="text-xs text-slate-400">Apply trainee ID overlay during document or media playback</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWatermarked(!isWatermarked)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isWatermarked ? 'bg-accent' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isWatermarked ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Version Code</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                    value={versionCode}
                    onChange={(e) => setVersionCode(parseInt(e.target.value) || 1)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Copyright Expiration (Optional)</label>
                  <input
                    type="datetime-local"
                    className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
                    value={copyrightExpiration}
                    onChange={(e) => setCopyrightExpiration(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white"
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
              >
                <option value="video">Video</option>
                <option value="pdf">PDF</option>
                <option value="ppt">PPT</option>
                <option value="audio">Audio</option>
              </select>
              <select
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {['en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'or'].map((l) => (
                  <option key={l} value={l}>
                    {l.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tagging & Taxonomy
            </h4>
            <label className="block text-xs text-slate-400">Topic</label>
            <select
              className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              required
            >
              <option value="">Select topic</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <label className="block text-xs text-slate-400">Content Tag</label>
            <select
              className="w-full rounded-lg border border-border bg-surface-dark px-3 py-2 text-sm text-white"
              value={contentTag}
              onChange={(e) => setContentTag(e.target.value)}
            >
              <option value="field_work">Field Work</option>
              <option value="theory">Theory</option>
              <option value="safety">Safety</option>
            </select>
            {error && <p className="text-sm text-red-400">{String(error)}</p>}
          </div>
          <div className="lg:col-span-3 flex justify-end gap-3 border-t border-border pt-4">
            <button type="button" onClick={() => onClose(false)} className="px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              type="submit"
              disabled={upload.isPending}
              className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Save Content
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
