import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useContentDetail, useSetExpiry } from '../hooks/useContent'

/**
 * Content detail with inline viewer and access log (route /content/:id).
 * Super Admin may set expiry date on sensitive documents.
 */
export default function ContentDetailView() {
  const { id } = useParams()
  const { activeUser } = useAuth()
  const { data, isLoading } = useContentDetail(id)
  const setExpiry = useSetExpiry()
  const [expiryInput, setExpiryInput] = useState('')

  const isSuperAdmin = activeUser?.role === 'SUPER_ADMIN'

  if (isLoading) return <p className="text-slate-400">Loading…</p>
  if (!data) return <p className="text-red-400">Content not found</p>

  const mediaUrl = data.signed_url || data.file_url

  const saveExpiry = async () => {
    if (!expiryInput) return
    await setExpiry.mutateAsync({
      id: Number(id),
      expiresAt: new Date(expiryInput).toISOString(),
    })
  }

  return (
    <div className="space-y-6 text-slate-100">
      <Link to="/content" className="text-sm text-accent hover:underline">
        ← Back to library
      </Link>
      <header>
        <h1 className="text-2xl font-semibold">{data.title}</h1>
        <p className="text-slate-400">{data.description}</p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <span className="rounded bg-slate-700 px-2 py-1">{data.file_type}</span>
          <span className="rounded bg-slate-700 px-2 py-1">{data.language}</span>
          <span className="rounded bg-slate-700 px-2 py-1">{data.content_tag}</span>
          <span className="rounded bg-slate-700 px-2 py-1">{data.status}</span>
        </div>
      </header>

      {data.file_type === 'pdf' && mediaUrl && (
        <iframe title="PDF" src={mediaUrl} className="h-[70vh] w-full rounded-lg border border-border" />
      )}
      {data.file_type === 'video' && mediaUrl && (
        <video controls className="w-full rounded-lg border border-border" src={mediaUrl} />
      )}
      {data.file_type === 'audio' && mediaUrl && (
        <audio controls className="w-full" src={mediaUrl} />
      )}
      {data.watermark && (
        <p className="text-xs text-amber-400">
          Watermark required: {data.watermark_text}
        </p>
      )}

      {isSuperAdmin && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h3 className="text-sm font-semibold">Expiry (copyright)</h3>
          <div className="mt-2 flex gap-2">
            <input
              type="datetime-local"
              className="rounded border border-border bg-surface-dark px-3 py-2 text-sm text-white"
              value={expiryInput}
              onChange={(e) => setExpiryInput(e.target.value)}
            />
            <button
              type="button"
              onClick={saveExpiry}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
            >
              Set expiry
            </button>
          </div>
          {data.expires_at && (
            <p className="mt-2 text-xs text-slate-400">
              Current expiry: {new Date(data.expires_at).toLocaleString()}
            </p>
          )}
        </section>
      )}

      <section className="rounded-lg border border-border bg-surface">
        <h3 className="border-b border-border px-4 py-3 text-sm font-semibold">Access log</h3>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2">User</th>
              <th className="px-4 py-2">Action</th>
              <th className="px-4 py-2">Progress</th>
              <th className="px-4 py-2">When</th>
            </tr>
          </thead>
          <tbody>
            {(data.access_logs ?? []).map((log) => (
              <tr key={log.id} className="border-t border-border">
                <td className="px-4 py-2">{log.user_id}</td>
                <td className="px-4 py-2">{log.action}</td>
                <td className="px-4 py-2">
                  {log.progress_percent != null ? `${log.progress_percent}%` : '—'}
                </td>
                <td className="px-4 py-2 text-slate-400">
                  {new Date(log.accessed_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
