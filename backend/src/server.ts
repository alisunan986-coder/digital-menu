import { PrismaClient } from '@prisma/client'
import cors from 'cors'
import 'dotenv/config'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import bcrypt from 'bcryptjs' 
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { registerPasswordRecovery } from './password-recovery'

/* ────────────────────────────────────────────────────────── */

const prisma = new PrismaClient()
const app = express()
const PORT = Number(process.env.PORT ?? 5000)

// Trust the first proxy (Render/Cloudflare) so req.ip reflects the real client
// and the per-address rate limiter is not collapsed onto the proxy's address.
app.set('trust proxy', 1)

/** Public origin of the web app (also used for CORS and reset links). */
const APP_ORIGIN = (process.env.APP_ORIGIN?.trim() || 'http://localhost:5173').replace(/\/+$/, '')

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow server-to-server / curl (no Origin) and the configured frontend.
      if (!origin) return cb(null, true)
      cb(null, origin === APP_ORIGIN)
    },
  }),
)
app.use(express.json())

/* ────────────────────────────────────────────────────────── */
/* Dish photo uploads (kept on local disk, served statically) */

/** Folder holding every uploaded dish photo (UPLOAD_DIR on a host with a disk). */
const UPLOADS_DIR = process.env.UPLOAD_DIR?.trim() || path.join(__dirname, '..', 'uploads')
fs.mkdirSync(UPLOADS_DIR, { recursive: true })

/** Never trust the client filename: keep the extension, generate the rest. */
const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(ext) ? ext : '.jpg'
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    cb(null, `dish-${unique}${safeExt}`)
  },
})

/** Accept image files only, up to 12 MB (phone photos are usually ~3 MB). */
const dishUpload = multer({
  storage: uploadStorage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//i.test(file.mimetype)) {
      cb(null, true)
      return
    }
    cb(new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed.'))
  },
})

/** Uploaded photos are served at /uploads/<filename>. */
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }))

/**
 * Removes a stored dish photo from disk, so replacing or deleting a dish does
 * not leave orphan files behind. Anything that is not a /uploads/ path (an
 * external https URL, the fallback image) is left untouched.
 */
async function removeUploadedPhoto(imagePath?: string | null): Promise<void> {
  if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return

  const fileName = path.basename(imagePath)
  if (!fileName || fileName === '.' || fileName === '..') return

  try {
    await fs.promises.unlink(path.join(UPLOADS_DIR, fileName))
  } catch (error) {
    const code = (error as { code?: string })?.code
    if (code !== 'ENOENT') {
      console.warn('[uploads] could not remove', fileName, code ?? error)
    }
  }
}

/** Wraps async route handlers so rejections reach the error middleware. */
const asyncHandler =
  (handler: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res).catch(next)
  }

/* ────────────────────────────────────────────────────────── */
/* Telegram notification via Bot API                         */

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim()
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID?.trim()
// No weak default: bootstrap login only works when explicitly configured.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim() || ''

if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
  console.log(`✅ [telegram] Bot alert configured for Chat ID: ${TELEGRAM_CHAT_ID}`)
} else {
  console.warn(`[telegram] Push alerts disabled — missing credentials in .env`)
}

/** True when `value` is a usable bcrypt hash (rejects the schema default placeholder). */
function isBcryptHash(value: unknown): value is string {
  return typeof value === 'string' && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value.trim())
}

/**
 * Verifies the owner password against the single source of truth: the hash
 * stored on the Restaurant row.
 *
 * Once a real bcrypt hash is stored (the owner has set a password), that hash
 * is the ONLY accepted credential. ADMIN_PASSWORD from .env is a bootstrap
 * password used only while the row still holds the placeholder hash — it must
 * never keep working after a password change, otherwise the previous password
 * (the .env one) would still grant access.
 */
async function ownerPasswordMatches(password: unknown, storedHash: unknown): Promise<boolean> {
  if (typeof password !== 'string' || password === '') return false

  // A real hash exists: compare against it and nothing else.
  if (isBcryptHash(storedHash)) {
    return bcrypt.compare(password, storedHash.trim())
  }

  // Bootstrap only: no password has ever been set on this row.
  return ADMIN_PASSWORD !== '' && password === ADMIN_PASSWORD
}

/* ────────────────────────────────────────────────────────── */
/* Brute-force protection for the owner password routes        */

/**
 * Simple in-memory fixed-window limiter: after MAX_FAILED_ATTEMPTS wrong
 * passwords from one address inside FAILED_ATTEMPT_WINDOW_MS, that address is
 * blocked for BLOCK_MS. A correct password clears the counter, so normal use
 * is never affected. State is per-process — restarting the backend clears it.
 */
const MAX_FAILED_ATTEMPTS = 5
const FAILED_ATTEMPT_WINDOW_MS = 15 * 60 * 1000
const BLOCK_MS = 15 * 60 * 1000
const MAX_TRACKED_ADDRESSES = 5000

interface AttemptRecord {
  failures: number
  windowStartedAt: number
  blockedUntil: number
}

const passwordAttempts = new Map<string, AttemptRecord>()

/** One bucket per client address (no proxy sits in front of this app). */
function loginAttemptKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown'
}

/** Milliseconds left on the current block, or 0 when the caller may try. */
function blockedForMs(key: string): number {
  const record = passwordAttempts.get(key)
  if (!record) return 0

  const now = Date.now()
  if (record.blockedUntil > now) return record.blockedUntil - now

  // Block expired, or the failure window rolled over: forget the entry.
  if (record.blockedUntil > 0 || now - record.windowStartedAt > FAILED_ATTEMPT_WINDOW_MS) {
    passwordAttempts.delete(key)
  }
  return 0
}

function recordFailedAttempt(key: string): void {
  const now = Date.now()
  const record = passwordAttempts.get(key)

  if (!record || now - record.windowStartedAt > FAILED_ATTEMPT_WINDOW_MS) {
    passwordAttempts.set(key, { failures: 1, windowStartedAt: now, blockedUntil: 0 })
  } else {
    record.failures += 1
    if (record.failures >= MAX_FAILED_ATTEMPTS) record.blockedUntil = now + BLOCK_MS
  }

  // Bound the map's growth behind long-lived, ever-changing addresses.
  if (passwordAttempts.size > MAX_TRACKED_ADDRESSES) {
    for (const [address, entry] of passwordAttempts) {
      if (entry.blockedUntil <= now && now - entry.windowStartedAt > FAILED_ATTEMPT_WINDOW_MS) {
        passwordAttempts.delete(address)
      }
    }
  }
}

function clearFailedAttempts(key: string): void {
  passwordAttempts.delete(key)
}

/** Answers 429 and returns true while this address is blocked. */
function rejectIfBlocked(key: string, res: Response): boolean {
  const waitMs = blockedForMs(key)
  if (waitMs === 0) return false

  const minutes = Math.max(1, Math.ceil(waitMs / 60000))
  res.setHeader('Retry-After', Math.ceil(waitMs / 1000))
  res.status(429).json({
    error: `Too many incorrect password attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
  })
  return true
}

function escapeMarkdown(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, '\\$&')
}

async function sendTelegramAlert(details: {
  rating: number
  name: string
  comment: string
  receivedAt: Date
}): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return

  const stars = '⭐'.repeat(details.rating) + '☆'.repeat(5 - details.rating)
  const message = [
    `🔔 *New Feedback — Taem Kitchen*`,
    ``,
    `*Rating:* ${stars} (${details.rating}/5)`,
    `*From:* ${escapeMarkdown(details.name)}`,
    `*Comment:* ${escapeMarkdown(details.comment || '—')}`,
    `*Time:* ${details.receivedAt.toUTCString()}`,
  ].join('\n')

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'Markdown',
      }),
    })

    if (response.ok) {
      console.log(`📱 [telegram] Alert sent to chat ${TELEGRAM_CHAT_ID}`)
    } else {
      const errData = await response.text()
      console.warn('[telegram] failed to send alert:', errData)
    }
  } catch (error) {
    console.warn('[telegram] error:', error instanceof Error ? error.message : error)
  }
}

/* ────────────────────────────────────────────────────────── */
/* Routes                                                     */

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() })
})

/** POST /api/admin/verify — verify owner password */
app.post(
  '/api/admin/verify',
  asyncHandler(async (req, res) => {
    const attemptKey = loginAttemptKey(req)
    if (rejectIfBlocked(attemptKey, res)) return

    const { password } = (req.body ?? {}) as { password?: unknown }

    if (typeof password !== 'string' || password === '') {
      res.status(400).json({ error: 'Field "password" is required.' })
      return
    }

    const restaurant = await prisma.restaurant.findFirst()
    const isMatch = await ownerPasswordMatches(password, restaurant?.password)

    if (!isMatch) {
      recordFailedAttempt(attemptKey)
      res.status(401).json({ error: 'Incorrect owner password.' })
      return
    }

    clearFailedAttempts(attemptKey)
    res.json({ success: true, message: 'Authenticated successfully' })
  }),
)

/** GET /api/menu — full menu for the app's restaurant (used by the web app). */
app.get(
  '/api/menu',
  asyncHandler(async (_req, res) => {
    const restaurant = await prisma.restaurant.findFirst({
      orderBy: { createdAt: 'asc' },
      include: {
        categories: {
          orderBy: { createdAt: 'asc' },
          include: {
            menuItems: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
    })

    if (!restaurant) {
      res.status(404).json({ error: 'No restaurant found in database.' })
      return
    }

    res.json(restaurant)
  }),
)

/** GET /api/menu/:slug — full menu for one restaurant. */
app.get(
  '/api/menu/:slug',
  asyncHandler(async (req, res) => {
    const restaurant = await prisma.restaurant.findUnique({
      where: { slug: req.params.slug },
      include: {
        categories: {
          orderBy: { createdAt: 'asc' },
          include: {
            menuItems: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
    })

    if (!restaurant) {
      res.status(404).json({ error: `No restaurant found for slug "${req.params.slug}"` })
      return
    }

    res.json(restaurant)
  }),
)
/**
 * POST /api/menu/items/upload — store a dish photo on disk.
 * multipart/form-data with a single `file` field; answers with the stored path.
 */
app.post('/api/menu/items/upload', dishUpload.single('file'), (req, res) => {
  const file = req.file

  if (!file) {
    res.status(400).json({ error: 'No image file received (expected field "file").' })
    return
  }

  const imagePath = `/uploads/${file.filename}`

  res.json({
    success: true,
    imagePath,
    url: `${req.protocol}://${req.get('host')}${imagePath}`,
  })
})

/** POST /api/menu/items — create a dish (no id) or update one (id provided). */
app.post(
  '/api/menu/items',
  asyncHandler(async (req, res) => {
    try {
      // 1. Destructure all body fields including Amharic properties
      const { id, name, nameAm, description, descriptionAm, price, image, imagePath, tag, tagAm, categoryName } = (req.body ?? {}) as {
        id?: unknown
        name?: unknown
        nameAm?: unknown
        description?: unknown
        descriptionAm?: unknown
        price?: unknown
        image?: unknown
        imagePath?: unknown
        tag?: unknown
        tagAm?: unknown
        categoryName?: unknown
      }

      if (typeof name !== 'string' || name.trim() === '') {
        res.status(400).json({ error: 'Field "name" is required.' })
        return
      }

      const parsedPrice = typeof price === 'number' ? price : parseFloat(String(price))
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        res.status(400).json({ error: 'Field "price" must be a positive number.' })
        return
      }

      // 2. Get or create default restaurant with all required schema properties
      let restaurant = await prisma.restaurant.findFirst()
      if (!restaurant) {
        restaurant = await prisma.restaurant.create({
          data: {
            slug: 'taem-kitchen',
            name: 'Taem Kitchen',
            phone: '+251 909 090 909',
            tagline: 'Authentic Ethiopian Flavors',
            subTagline: 'Fresh & Local Ingredients Daily',
            hours: JSON.stringify([{ days: 'Monday – Sunday', time: '7:00 AM – 10:00 PM' }]),
            location: 'Addis Ababa, Ethiopia',
          },
        })
      }

      // 3. Find or create Category
      const targetCatName = typeof categoryName === 'string' && categoryName.trim() !== ''
        ? categoryName.trim()
        : 'Breakfast'

      let category = await prisma.category.findFirst({
        where: { name: targetCatName, restaurantId: restaurant.id },
      })

      if (!category) {
        category = await prisma.category.create({
          data: {
            name: targetCatName,
            restaurantId: restaurant.id,
          },
        })
      }

      // 4. Sanitize and prepare dish data payload
      const itemData = {
        name: name.trim(),
        nameAm: typeof nameAm === 'string' && nameAm.trim() !== '' ? nameAm.trim() : null,
        description: typeof description === 'string' ? description.trim() : '',
        descriptionAm: typeof descriptionAm === 'string' && descriptionAm.trim() !== '' ? descriptionAm.trim() : null,
        price: parsedPrice,
        image: typeof image === 'string' && image.trim() !== ''
          ? image.trim()
          : 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=80',
        // Local photo path written by POST /api/menu/items/upload, e.g. /uploads/dish-123.jpg
        imagePath: typeof imagePath === 'string' && imagePath.trim() !== '' ? imagePath.trim() : null,
        tag: typeof tag === 'string' && tag.trim() !== '' ? tag.trim() : null,
        tagAm: typeof tagAm === 'string' && tagAm.trim() !== '' ? tagAm.trim() : null,
        categoryId: category.id,
      }

      // 5. Persist the dish.
      // Without an id this is a plain create. With an id, an existing row is
      // updated, and a row that does not exist yet is created *under that same
      // id* — otherwise the upsert silently created a duplicate row with a new
      // cuid and the client could never match the response back to its dish.
      const targetId = typeof id === 'string' && id.trim() !== '' ? id.trim() : undefined

      // Remember the photo this dish points at now, so a replaced upload can be
      // removed from disk once the new record is saved.
      const previousPhotoPath = targetId
        ? (
            await prisma.menuItem.findUnique({
              where: { id: targetId },
              select: { imagePath: true },
            })
          )?.imagePath ?? null
        : null

      const savedDish = targetId
        ? await prisma.menuItem.upsert({
            where: { id: targetId },
            update: itemData,
            create: { id: targetId, ...itemData },
            include: { category: true },
          })
        : await prisma.menuItem.create({
            data: itemData,
            include: { category: true },
          })

      // The old file is only removed after the new path is committed.
      if (previousPhotoPath && previousPhotoPath !== savedDish.imagePath) {
        await removeUploadedPhoto(previousPhotoPath)
      }

      res.json(savedDish)
    } catch (error) {
      console.error('[menu] failed to save dish:', error)
      res.status(500).json({ error: 'Failed to save dish.' })
    }
  })
)
/** DELETE /api/menu/items/:id — delete a dish from the menu */
app.delete(
  '/api/menu/items/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id) {
      res.status(400).json({ error: 'Item ID is required.' })
      return
    }

    try {
      const deleted = await prisma.menuItem.delete({
        where: { id },
        select: { imagePath: true },
      })

      // Drop the dish's uploaded photo together with the dish itself.
      await removeUploadedPhoto(deleted.imagePath)

      res.json({ success: true, message: 'Item deleted successfully.' })
    } catch (error) {
      const prismaError = error as { code?: string }
      if (prismaError?.code === 'P2025') {
        res.status(404).json({ error: 'Item not found in database.' })
        return
      }
      console.error('[menu] failed to delete dish:', error)
      res.status(500).json({ error: 'Failed to delete dish.' })
    }
  }),
)

/** POST /api/feedback — store a 5-star review + Telegram push alert. */
app.post(
  '/api/feedback',
  asyncHandler(async (req, res) => {
    const { rating, customerName, comment, restaurantId, restaurantSlug } = (req.body ?? {}) as {
      rating?: unknown
      customerName?: unknown
      comment?: unknown
      restaurantId?: unknown
      restaurantSlug?: unknown
    }

    if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Field "rating" must be an integer between 1 and 5.' })
      return
    }
    if (comment !== undefined && typeof comment !== 'string') {
      res.status(400).json({ error: 'Field "comment" must be a string.' })
      return
    }
    if (customerName !== undefined && typeof customerName !== 'string') {
      res.status(400).json({ error: 'Field "customerName" must be a string.' })
      return
    }

    let resolvedId: string | null = null
    if (typeof restaurantId === 'string' && restaurantId !== '') {
      resolvedId = restaurantId
    } else if (typeof restaurantSlug === 'string' && restaurantSlug !== '') {
      const restaurant = await prisma.restaurant.findUnique({
        where: { slug: restaurantSlug },
        select: { id: true },
      })
      if (!restaurant) {
        res.status(404).json({ error: `No restaurant found for slug "${restaurantSlug}"` })
        return
      }
      resolvedId = restaurant.id
    } else {
      const defaultRestaurant = await prisma.restaurant.findFirst({
        select: { id: true },
      })
      if (!defaultRestaurant) {
        res.status(400).json({ error: 'No restaurant found in database to attach feedback to.' })
        return
      }
      resolvedId = defaultRestaurant.id
    }

    const feedback = await prisma.feedback.create({
      data: {
        rating,
        customerName: typeof customerName === 'string' ? customerName.trim() || null : null,
        comment: typeof comment === 'string' ? comment : '',
        restaurantId: resolvedId,
      },
    })

    void sendTelegramAlert({
      rating,
      name: feedback.customerName ?? 'Anonymous',
      comment: feedback.comment,
      receivedAt: feedback.createdAt,
    })

    res.status(201).json(feedback)
  }),
)
/** POST /api/admin/change-password — set a new owner password. */
app.post(
  '/api/admin/change-password',
  asyncHandler(async (req, res) => {
    // Guessing the current password here is the same attack as guessing it at
    // login, so both routes share one per-address counter.
    const attemptKey = loginAttemptKey(req)
    if (rejectIfBlocked(attemptKey, res)) return

    try {
      const { currentPassword, newPassword } = (req.body ?? {}) as {
        currentPassword?: unknown
        newPassword?: unknown
      }

      if (typeof currentPassword !== 'string' || currentPassword === '') {
        res.status(400).json({ error: 'Field "currentPassword" is required.' })
        return
      }
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        res.status(400).json({ error: 'Field "newPassword" must be at least 6 characters.' })
        return
      }

      const restaurant = await prisma.restaurant.findFirst()
      if (!restaurant) {
        res.status(404).json({ error: 'Restaurant record not found.' })
        return
      }

      // Same check the owner login uses: strictly the stored hash once one exists.
      const isMatch = await ownerPasswordMatches(currentPassword, restaurant.password)
      if (!isMatch) {
        recordFailedAttempt(attemptKey)
        res.status(400).json({ error: 'Incorrect current password.' })
        return
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10)
      await prisma.restaurant.update({
        where: { id: restaurant.id },
        data: { password: hashedPassword },
      })

      clearFailedAttempts(attemptKey)
      res.json({ success: true, message: 'Password updated successfully!' })
    } catch (error) {
      console.error('[admin] password change failed:', error)
      res.status(500).json({ error: 'Server error updating password.' })
    }
  }),
)

/* ────────────────────────────────────────────────────────── */
/* Owner password recovery (email link) — its own routes only  */

registerPasswordRecovery(app, prisma, (req) => clearFailedAttempts(loginAttemptKey(req)))

/* ────────────────────────────────────────────────────────── */
/* Fallback + error middleware                                */

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const prismaError = error as { code?: string; message?: string }

  if (prismaError?.code === 'P2025') {
    res.status(404).json({ error: 'Record not found (nothing to update).' })
    return
  }
  if (prismaError?.code === 'P2003') {
    res.status(400).json({ error: 'Related record does not exist (foreign key violation).' })
    return
  }

  console.error('[api] unhandled error:', error)
  res.status(500).json({ error: 'Internal server error' })
})

/* ────────────────────────────────────────────────────────── */

app.listen(PORT, () => {
  console.log(`✅ API server listening on http://localhost:${PORT}`)
  console.log(`   POST /api/admin/verify — verify owner passcode`)
  console.log(`   GET  /api/menu/:slug   — fetch full menu`)
  console.log(`   POST /api/menu/items   — add or update a dish`)
  console.log(`   DELETE /api/menu/items/:id — delete a dish`)
  console.log(`   POST /api/feedback     — store a review + Telegram alert`)
})