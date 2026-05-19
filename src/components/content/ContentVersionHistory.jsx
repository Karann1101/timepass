import { useState } from 'react'
import { useContentVersions, useUploadVersion } from '../../hooks/useContent'

/**
 * Modal listing archived versions; supports uploading a new version with change notes.
 */
export default function ContentVersionHistory({ open, contentId, onClose }) {
  const { data, isLoading } = useContentVersions(contentId)
  const uploadVersion = useUploadVersion()
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)

  if (!open || !contentId) return null

  const versions = data?.versions ?? []

  const submitVersion = async (e) => {
    e.preventDefault()
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    if (notes) fd.append('change_notes', notes)
    await uploadVersion.mutateAsync({ id: contentId, formData: fd, onProgress: setProgress })
    setFile(null)
    setNotes('')
    onClose(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-surface-dark">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="font-semibold text-white">Version History</h3>
          <button type="button" onClick={() => onClose(false)} className="text-slate-400">
            ✕
          </button>
        </div>
        <div className="max-h-64 overflow-y-auto">
          {isLoading ? (
            <p className="p-4 text-slate-400">Loading…</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-dark text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2">Version</th>
                  <th className="px-4 py-2">Notes</th>
                  <th className="px-4 py-2">By</th>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id} className="border-t border-border">
                    <td className="px-4 py-2 font-mono">v{v.version_number}</td>
                    <td className="px-4 py-2 text-slate-300">{v.change_notes || '—'}</td>
                    <td className="px-4 py-2">{v.uploaded_by}</td>
                    <td className="px-4 py-2 text-slate-400">
                      {new Date(v.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2">
                      <a
                        href={v.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent hover:underline"
                      >
                        Preview
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <form onSubmit={submitVersion} className="space-y-3 border-t border-border p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Upload new version</p>
          <input type="file" onChange={(e) => setFile(e.target.files[0])} className="text-sm text-slate-300" />
          <input
            className="w-full rounded border border-border bg-surface px-3 py-2 text-sm text-white"
            placeholder="Change notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {file && (
            <div className="h-1.5 overflow-hidden rounded bg-slate-700">
              <div className="h-full bg-accent" style={{ width: `${progress}%` }} />
            </div>
          )}
          <button
            type="submit"
            disabled={!file || uploadVersion.isPending}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Upload Version
          </button>
        </form>
      </div>
    </div>
  )
}
