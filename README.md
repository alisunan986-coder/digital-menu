# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Owner password recovery

The owner password is stored as a bcrypt hash (`bcrypt.hash(password, 10)`) on the
single `Restaurant` row. After the first password change in the owner panel
(`/#owner` → **Change Password**), that stored hash is the **only** accepted
credential — `ADMIN_PASSWORD` from `backend/.env` is bootstrap-only (it works
only while the row still holds the schema placeholder hash) and is ignored from
then on.

If the owner password is forgotten, reset the hash from the machine running the
backend:

```bash
cd backend
npm run password:reset                        # generates and prints a temporary password
npm run password:reset -- "my-new-password"   # or set an exact password (min 6 chars)
```

Then sign in at `/#owner` with that password and change it again from the panel.

Five wrong passwords from one address block that address for 15 minutes on
`/api/admin/verify` and `/api/admin/change-password` (HTTP 429 with a
`Retry-After` header); a correct password clears the count. The counter is
in-memory, so restarting the backend clears it too.
The script updates the same `Restaurant.password` column the login route reads,
so the previous password stops working immediately. It needs the backend's `DATABASE_URL` (loaded from `backend/.env`). A password
passed on the command line also lands in your shell history — use the generated
temporary password if that matters.

## Password recovery by email

The owner panel has a self-service recovery screen at **`/#owner-recover`**
(it renders instead of the menu app; the panel itself is untouched):

1. Open `/#owner-recover` and press **Email me a reset link**.
2. A one-time link arrives at `FEEDBACK_EMAIL_TO` and opens
   `/#owner-recover?token=…`.
3. Choose the new password there. The old password stops working immediately,
   and any failed-login block for that address is lifted.

How it is built: `backend/src/password-recovery.ts` registers
`POST /api/admin/password-reset/request` and
`POST /api/admin/password-reset/confirm`. The token is 32 random bytes; only its
SHA-256 is stored in the new `PasswordResetToken` table, it expires after 15
minutes, works once, and issuing a new one invalidates the previous link. The
request route always answers `{ success: true }` and is throttled to one request
per hour per address.

Configuration:
- email uses the existing `SMTP_*` and `FEEDBACK_EMAIL_TO` settings — with no
  SMTP configured the request route answers success but sends nothing and the
  backend log explains it;
- `APP_ORIGIN` (optional, default `http://localhost:5173`) is the public origin
  the emailed link points at — set it to the deployed site's URL.

If email is unavailable, the offline fallback is still
`cd backend && npm run password:reset`.

## Deploying the app

The web app and the API are deployed separately, so two settings connect them.

1. **Frontend** (Vercel or any static host) — build `npm run build`, output
   `dist`. Set `VITE_API_URL` to the API's public origin in the build
   environment:

   ```
   VITE_API_URL="https://taem-kitchen-api.onrender.com"
   ```

   The app reads it once in `src/api.ts` and uses it as the origin for every API
   request and for uploaded dish photos. When the variable is unset it falls
   back to `http://localhost:5000`, so local development needs no configuration.
   Vite inlines it at build time: set it before building, and redeploy after
   changing it. A trailing slash is ignored.

2. **Backend** (Render) — set `APP_ORIGIN` to the deployed frontend origin so
   emailed reset links open the real site instead of `http://localhost:5173`:

   ```
   APP_ORIGIN="https://taem-kitchen.vercel.app"
   ```

   Keep the rest of `backend/.env` (`DATABASE_URL`, `SMTP_*`,
   `FEEDBACK_EMAIL_TO`, `TELEGRAM_*`) in the host's environment variables
   rather than in the repository.

Things worth knowing before going live:

- the app uses hash routes (`/#owner`, `/#owner-recover`), so a static host
  needs no rewrite rules;
- `DATABASE_URL` is a SQLite file and dish photos are written to
  `backend/uploads`. Render's filesystem is ephemeral — both are wiped on every
  deploy, restart and idle spin-down. Attach a persistent disk (paid service)
  and point `DATABASE_URL` at it, or move to Postgres;
- Render free web services block outbound SMTP (ports 25/465/587), so reset and
  feedback emails time out there. Use a paid instance or an HTTP email API.
