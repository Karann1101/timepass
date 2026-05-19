import { useState } from 'react'
import { useReleaseContent } from '../../hooks/useContent'

/**
 * Slide-out drawer to release content (immediate / pre-study / timed).
 * Pre-study defaults release_at to 48h before session when session linked.
 */
export default function ContentReleasePanel({ open, contentId, onClose }) {
  const [releaseType, setReleaseType] = useState('immediate')
  const [releaseAt, setReleaseAt] = useState('')
  const [sessionId, setSessionId] = useState('')
  const release = useReleaseContent()

  if (!open || !contentId) return null

  const submit = async (e) => {
    e.preventDefault()
    const body = {
      release_type: releaseType,
      training_session_id: sessionId ? Number(sessionId) : null,
    }
    if (releaseType !== 'immediate' && releaseAt) {
      body.release_at = new Date(releaseAt).toISOString()
    }
    await release.mutateAsync({ id: contentId, body })
    onClose(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div className="flex h-full w-full max-w-md flex-col border-l border-border bg-surface-dark shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="font-semibold text-white">Release Content</h3>
          <button type="button" onClick={() => onClose(false)} className="text-slate-400">
            ✕
          </button>
        </div>
        <form onSubmit={submit} className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          <div className="flex rounded-lg border border-border p-1">
            {['immediate', 'pre_study', 'timed'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setReleaseType(t)}
                className={`flex-1 rounded-md px-2 py-2 text-xs font-medium ${
                  releaseType === t ? 'bg-accent text-white' : 'text-slate-400'
                }`}
              >
                {t === 'immediate' ? 'Immediate' : t === 'pre_study' ? 'Pre-Study' : 'Timed'}
              </button>
            ))}
          </div>
          {(releaseType === 'pre_study' || releaseType === 'timed') && (
            <label className="block text-sm text-slate-400">
              Release at
              <input
                type="datetime-local"
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white"
                value={releaseAt}
                onChange={(e) => setReleaseAt(e.target.value)}
              />
            </label>
          )}
          <label className="block text-sm text-slate-400">
            Training session ID (optional)
            <input
              type="number"
              placeholder="Search / enter session id"
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={release.isPending}
            className="mt-auto rounded-lg bg-accent py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Submit Release
          </button>
        </form>
      </div>
    </div>
  )
}
