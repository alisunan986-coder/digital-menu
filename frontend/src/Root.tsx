import { useEffect, useState } from 'react'
import App from './App.tsx'
import { PasswordRecoveryPage } from './PasswordRecoveryPage.tsx'

/* Hash router for the one screen that lives outside the menu app. Everything
   else falls through to App, which handles its own `#owner` route. */
export function Root() {
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  if (hash.includes('owner-recover')) return <PasswordRecoveryPage />
  return <App />
}
