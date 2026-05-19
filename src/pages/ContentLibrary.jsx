import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ContentReleasePanel from '../components/content/ContentReleasePanel'
import ContentUploadModal from '../components/content/ContentUploadModal'
import ContentVersionHistory from '../components/content/ContentVersionHistory'
import { useContentList, useDeleteContent } from '../hooks/useContent'

const STATUS_COLOR = {
  Draft: 'bg-slate-600',
  Released: 'bg-emerald-500',
  Expired: 'bg-red-500',
}

/**
 * Main Content Library admin page (/content).
 * Trainers see drafts; table supports filter + row actions.
 */
export default function ContentLibrary() {
  const { activeUser } = useAuth()
  const [filters, setFilters] = useState({ page: 1, page_size: 20 })
  const [search, setSearch] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [releaseId, setReleaseId] = useState(null)
  const [versionId, setVersionId] = useState(null)

  const queryFilters = useMemo(
    () => ({ ...filters, search: search || undefined }),
    [filters, search],
  )
  const { data, isLoading, refetch } = useContentList(queryFilters)
  const deleteMut = useDeleteContent()

  const isSuperAdmin = activeUser?.role === 'SUPER_ADMIN'

  return (
    <div className="flex flex-col gap-4 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Digital Content Repository</h2>
          <p className="text-sm text-slate-400">
            Upload, tag, version, and release training materials.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
        >
          Upload New
        </button>
      </header>

      <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-surface p-3">
        <select
          className="rounded border border-border bg-surface-dark px-2 py-1.5 text-sm"
          onChange={(e) =>
            setFilters((f) => ({ ...f, file_type: e.target.value || undefined, page: 1 }))
          }
        >
          <option value="">All types</option>
          <option value="pdf">PDF</option>
          <option value="video">Video</option>
          <option value="ppt">PPT</option>
          <option value="audio">Audio</option>
        </select>
        <select
          className="rounded border border-border bg-surface-dark px-2 py-1.5 text-sm"
          onChange={(e) =>
            setFilters((f) => ({ ...f, content_tag: e.target.value || undefined, page: 1 }))
          }
        >
          <option value="">All tags</option>
          <option value="field_work">Field Work</option>
          <option value="theory">Theory</option>
          <option value="safety">Safety</option>
        </select>
        <select
          className="rounded border border-border bg-surface-dark px-2 py-1.5 text-sm"
          onChange={(e) =>
            setFilters((f) => ({ ...f, language: e.target.value || undefined, page: 1 }))
          }
        >
          <option value="">All languages</option>
          {['en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'or'].map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <input
          className="min-w-[200px] flex-1 rounded border border-border bg-surface-dark px-3 py-1.5 text-sm"
          placeholder="Search title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        {isLoading ? (
          <p className="p-8 text-center text-slate-400">Loading…</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-dark text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Language</th>
                <th className="px-4 py-3">Tag</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((item) => (
                <tr key={item.id} className="border-t border-border hover:bg-surface-dark/50">
                  <td className="px-4 py-3 font-medium">{item.title}</td>
                  <td className="px-4 py-3 uppercase text-slate-400">{item.file_type}</td>
                  <td className="px-4 py-3">{item.language}</td>
                  <td className="px-4 py-3">{item.content_tag}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-white ${STATUS_COLOR[item.status] || 'bg-slate-600'}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2 text-xs">
                      <Link to={`/content/${item.id}`} className="text-accent hover:underline">
                        View
                      </Link>
                      <button
                        type="button"
                        className="text-slate-300 hover:text-white"
                        onClick={() => setReleaseId(item.id)}
                      >
                        Release
                      </button>
                      <button
                        type="button"
                        className="text-slate-300 hover:text-white"
                        onClick={() => setVersionId(item.id)}
                      >
                        Versions
                      </button>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          className="text-red-400 hover:underline"
                          onClick={() => deleteMut.mutate(item.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ContentUploadModal
        open={uploadOpen}
        onClose={(ok) => {
          setUploadOpen(false)
          if (ok) refetch()
        }}
      />
      <ContentReleasePanel
        open={Boolean(releaseId)}
        contentId={releaseId}
        onClose={(ok) => {
          setReleaseId(null)
          if (ok) refetch()
        }}
      />
      <ContentVersionHistory
        open={Boolean(versionId)}
        contentId={versionId}
        onClose={(ok) => {
          setVersionId(null)
          if (ok) refetch()
        }}
      />
    </div>
  )
}
