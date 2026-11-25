import { useState } from 'react'
import type { FormEvent } from 'react'
import { API_ORIGIN } from './api'

/* Standalone owner-password recovery screen, reached at:
     #owner-recover            → ask for a one-time reset link by email
     #owner-recover?token=...  → set a new password with that link
   It renders instead of the menu app, so nothing in the panel changes. */

/** Reads `?token=` out of the URL hash (a fragment is never sent to the server). */
function readToken(): string {
  const [, query = ''] = window.location.hash.split('?')
  return new URLSearchParams(query).get('token')?.trim() ?? ''
}

export function PasswordRecoveryPage() {
  const token = readToken()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [isDone, setIsDone] = useState(false)

  const goToLogin = () => {
    window.location.hash = '#owner'
  }

  const requestLink = async () => {
    setIsBusy(true)
    setError('')
    setStatus('')

    try {
      const response = await fetch(`${API_ORIGIN}/api/admin/password-reset/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || `Request failed (HTTP ${response.status})`)
      }

      setStatus(
        'If an owner email is configured, a reset link is on its way. It expires in 15 minutes and works once.',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request a reset link.')
    } finally {
      setIsBusy(false)
    }
  }

  const savePassword = async (event: FormEvent) => {
    event.preventDefault()

    if (password !== confirmation) {
      setError('New passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setIsBusy(true)
    setError('')

    try {
      const response = await fetch(`${API_ORIGIN}/api/admin/password-reset/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || `Could not update the password (HTTP ${response.status})`)
      }

      setIsDone(true)
      setPassword('')
      setConfirmation('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the password.')
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-stone-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h1 className="text-xl font-bold text-stone-900">Owner password recovery</h1>

        {isDone ? (
          <>
            <p className="mt-2 text-sm text-stone-600">
              Password updated. Sign in with your new password — the previous one no longer works.
            </p>
            <button
              type="button"
              onClick={goToLogin}
              className="mt-5 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600"
            >
              Go to owner login
            </button>
          </>
        ) : token ? (
          <>
            <p className="mt-1 text-sm text-stone-500">Choose a new password for the owner panel.</p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-600">{error}</div>
            )}

            <form onSubmit={savePassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600">New Password</label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Confirm New Password</label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={goToLogin}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-500 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
                >
                  {isBusy ? 'Saving...' : 'Save Password'}
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-stone-500">
              Ask for a one-time link by email, then choose a new password from it.
            </p>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-600">{error}</div>
            )}
            {status && (
              <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                {status}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={goToLogin}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-500 hover:bg-stone-100"
              >
                Back to login
              </button>
              <button
                type="button"
                onClick={requestLink}
                disabled={isBusy}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
              >
                {isBusy ? 'Sending...' : 'Email me a reset link'}
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-stone-400">
              No email configured? On the server, run <code>cd backend &amp;&amp; npm run password:reset</code>.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
