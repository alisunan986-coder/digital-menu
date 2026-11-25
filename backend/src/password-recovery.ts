/**
 * Owner password recovery by email.
 *
 * A forgotten owner password can be reset without shell access: the panel's
 * recovery screen (`#owner-recover`) asks for a one-time link, this module
 * emails it, and the link sets a new bcrypt hash on the Restaurant row.
 *
 * Additive on purpose: it registers its own routes and never touches the login
 * (`/api/admin/verify`) or change-password routes.
 *
 * Security notes:
 * - the token is 32 random bytes and only its SHA-256 hash is stored;
 * - it is single use and expires after 15 minutes;
 * - issuing a new one replaces every earlier token for the restaurant;
 * - the raw token is only ever in the emailed link, never in logs or the DB;
 * - the request route always answers `{ success: true }`, so it reveals nothing
 *   about whether email delivery is configured;
 * - requests from one address are throttled to one per hour.
 */
import { createHash, randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import 'dotenv/config'
import type { Express, NextFunction, Request, Response } from 'express'
import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'

const TOKEN_TTL_MINUTES = 15
const TOKEN_TTL_MS = TOKEN_TTL_MINUTES * 60 * 1000
const REQUEST_COOLDOWN_MS = 60 * 60 * 1000
/** Must match the minimum the change-password route enforces. */
const MIN_PASSWORD_LENGTH = 6
const SALT_ROUNDS = 10

/** Where the emailed link points: the web app's public origin. */
const APP_ORIGIN = (process.env.APP_ORIGIN?.trim() || 'http://localhost:5173').replace(/\/+$/, '')

interface Mailer {
  transport: Transporter
  to: string
  from: string
}

/** Mirrors normalizeSmtpSecret in server.ts / email-smoke-test.ts. */
function normalizeSmtpSecret(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return trimmed
  const compact = trimmed.replace(/\s+/g, '')
  return /^[a-z0-9]{16}$/i.test(compact) ? compact : trimmed
}

/** null when SMTP is not configured — recovery then falls back to the CLI. */
function createMailer(): Mailer | null {
  const host = process.env.SMTP_HOST?.trim()
  const user = process.env.SMTP_USER?.trim()
  const pass = normalizeSmtpSecret(process.env.SMTP_PASS)
  const to = process.env.FEEDBACK_EMAIL_TO?.trim()

  if (!host || !user || !pass || !to) return null

  const parsedPort = Number(process.env.SMTP_PORT ?? 587)
  const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 587
  const from = process.env.FEEDBACK_EMAIL_FROM?.trim() || user

  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  })

  return { transport, to, from }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** `owner@example.com` → `ow***@example.com`, so logs never carry the address. */
function maskAddress(address: string): string {
  const at = address.lastIndexOf('@')
  if (at <= 0) return '(configured address)'
  return `${address.slice(0, 2)}***${address.slice(at)}`
}

function clientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown'
}

function asyncHandler(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res).catch(next)
  }
}

/** Addresses that recently received a reset link: one request per hour each. */
const lastRequestAt = new Map<string, number>()

function cooldownRemainingMs(key: string, now: number): number {
  const last = lastRequestAt.get(key)
  return last !== undefined && now - last < REQUEST_COOLDOWN_MS ? REQUEST_COOLDOWN_MS - (now - last) : 0
}

/** Records a delivered request and drops entries whose hour has passed, so the map cannot grow forever. */
function rememberRequest(key: string, now: number): void {
  lastRequestAt.set(key, now)
  for (const [other, at] of lastRequestAt) {
    if (now - at >= REQUEST_COOLDOWN_MS) lastRequestAt.delete(other)
  }
}

/** Creates a token and emails its link. Returns true only when the email went out. */
async function sendResetLink(prisma: PrismaClient, mailer: Mailer): Promise<boolean> {
  const restaurant = await prisma.restaurant.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!restaurant) {
    console.warn('[password-reset] no Restaurant row — cannot issue a reset token')
    return false
  }

  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashToken(token)

  // One live token per restaurant: any earlier link stops working now.
  await prisma.passwordResetToken.deleteMany({ where: { restaurantId: restaurant.id } })
  await prisma.passwordResetToken.create({
    data: {
      restaurantId: restaurant.id,
      tokenHash,
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    },
  })

  const link = `${APP_ORIGIN}/#owner-recover?token=${token}`

  try {
    await mailer.transport.sendMail({
      from: `"Taem Kitchen" <${mailer.from}>`,
      to: mailer.to,
      subject: 'Reset your Taem Kitchen owner password',
      text: [
        'Someone asked to reset the owner password for the Taem Kitchen digital menu.',
        '',
        `Open this link within ${TOKEN_TTL_MINUTES} minutes to choose a new password:`,
        link,
        '',
        'The link only works once. If you did not ask for it, ignore this email — nothing has changed.',
      ].join('\n'),
      html: [
        '<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:12px">',
        '<h2 style="margin:0 0 12px;color:#1c1917">Reset your owner password</h2>',
        '<p style="margin:0 0 16px;color:#57534e">Someone asked to reset the owner password for the Taem Kitchen digital menu.</p>',
        `<p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#f59e0b;color:#fff;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:10px">Choose a new password</a></p>`,
        `<p style="margin:0;color:#78716c;font-size:13px">The link expires in ${TOKEN_TTL_MINUTES} minutes and works once. If you did not ask for it, ignore this email — nothing has changed.</p>`,
        '</div>',
      ].join(''),
    })
    console.log('[password-reset] reset link emailed to', maskAddress(mailer.to))
    return true
  } catch (error) {
    // No usable link without a delivered email: drop the token so nothing lingers.
    await prisma.passwordResetToken.deleteMany({ where: { tokenHash } })
    console.error(
      '[password-reset] could not send the reset email:',
      error instanceof Error ? error.message : error,
    )
    return false
  }
}

export function registerPasswordRecovery(
  app: Express,
  prisma: PrismaClient,
  /** Lets a successful reset clear the failed-login block for that address. */
  onPasswordReset?: (req: Request) => void,
): void {
  const mailer = createMailer()

  if (mailer) {
    console.log(`[password-reset] emailed reset links go to ${maskAddress(mailer.to)}`)
  } else {
    console.warn(
      '[password-reset] SMTP is not configured — reset links cannot be emailed. Use `npm run password:reset` instead.',
    )
  }

  /** POST /api/admin/password-reset/request — email a single-use reset link. */
  app.post(
    '/api/admin/password-reset/request',
    asyncHandler(async (req, res) => {
      const key = clientKey(req)
      const now = Date.now()
      const waitMs = cooldownRemainingMs(key, now)

      if (waitMs > 0) {
        res.setHeader('Retry-After', Math.ceil(waitMs / 1000))
        res.status(429).json({
          error: `A reset link was requested recently. Try again in ${Math.ceil(waitMs / 60000)} minute(s), or run \`npm run password:reset\` on the server.`,
        })
        return
      }

      // Only a delivered email starts the cooldown, so a broken SMTP setup can
      // be fixed and retried instead of locking the owner out for an hour.
      if (mailer && (await sendResetLink(prisma, mailer))) rememberRequest(key, now)

      res.json({ success: true })
    }),
  )

  /** POST /api/admin/password-reset/confirm — set a new password from a link. */
  app.post(
    '/api/admin/password-reset/confirm',
    asyncHandler(async (req, res) => {
      const { token, newPassword } = (req.body ?? {}) as { token?: unknown; newPassword?: unknown }

      if (typeof token !== 'string' || token.trim() === '') {
        res.status(400).json({ error: 'Field "token" is required.' })
        return
      }
      if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
        res
          .status(400)
          .json({ error: `Field "newPassword" must be at least ${MIN_PASSWORD_LENGTH} characters.` })
        return
      }

      const record = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(token.trim()) },
      })

      if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
        res.status(400).json({
          error: 'This reset link is invalid or has expired. Request a new one from the recovery screen.',
        })
        return
      }

      const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS)
      const usedAt = new Date()

      await prisma.$transaction([
        prisma.restaurant.update({
          where: { id: record.restaurantId },
          data: { password: passwordHash },
        }),
        prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt } }),
        // Any other outstanding link dies with this one.
        prisma.passwordResetToken.deleteMany({
          where: { restaurantId: record.restaurantId, id: { not: record.id } },
        }),
      ])

      // The owner may have been blocked by failed login attempts; a completed
      // reset lifts that for their address so the new password works at once.
      onPasswordReset?.(req)

      console.log('[password-reset] owner password replaced from an emailed link')
      res.json({ success: true, message: 'Password updated. Sign in with your new password.' })
    }),
  )
}
