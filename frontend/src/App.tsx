import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { API_ORIGIN } from './api'
import {
  Check,
  Clock,
  Heart,
  House,
  ImagePlus,
  Lock,
  LogOut,
  MapPin,
  Maximize2,
  MessageCircle,
  Minimize2,
  Pencil,
  Plus,
  Phone,
  Quote,
  RotateCw,
  Search,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  UtensilsCrossed,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { CATEGORIES, MENU_ITEMS, RESTAURANT } from './data/menuData'
import type { Category, MenuItem } from './data/menuData'
import { TRANSLATIONS } from './data/i18n/translations'
import type { Language } from './data/i18n/translations'
/* ────────────────────────────────────────────────────────── */

type View = 'home' | 'favorites' | 'feedback' | 'owner'

const FAVORITES_STORAGE_KEY = 'taem-kitchen-favorites'
const LANGUAGE_STORAGE_KEY = 'taem-kitchen-language'

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=80'

/** Turns a stored /uploads/... path into a full URL an <img> can load. */
function resolveImage(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return ''
  const value = pathOrUrl.trim()
  if (value === '') return ''
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value
  }
  return `${API_ORIGIN}${value.startsWith('/') ? '' : '/'}${value}`
}

/** Shape of a dish as returned by POST /api/menu/items (Prisma MenuItem + category). */
interface ApiDish {
  id: string
  name: string
  nameAm?: string | null
  description?: string | null
  descriptionAm?: string | null
  price?: number | string
  image?: string | null
  imagePath?: string | null
  tag?: string | null
  tagAm?: string | null
  categoryId?: string
  category?: { id?: string; name?: string | null } | null
}

/** Converts the API dish into the MenuItem shape the UI renders. */
function toMenuItem(dish: ApiDish): MenuItem {
  return {
    id: dish.id,
    name: dish.name,
    nameAm: dish.nameAm ?? undefined,
    description: dish.description ?? '',
    descriptionAm: dish.descriptionAm ?? undefined,
    price: Number(dish.price) || 0,
    image: resolveImage(dish.imagePath) || dish.image || HERO_IMAGE,
    imagePath: dish.imagePath ?? undefined,
    tag: dish.tag ?? null,
    tagAm: dish.tagAm ?? null,
    category: (dish.category?.name ?? 'Breakfast') as Category,
    categoryId: dish.categoryId ?? dish.category?.id,
  }
}

/** GET /api/menu response (Prisma Restaurant with categories and their dishes). */
interface ApiCategory {
  id: string
  name: string
  menuItems?: ApiDish[]
}

interface ApiRestaurant {
  categories?: ApiCategory[]
}

/** Flattens the API menu into the flat MenuItem list the UI renders. */
function menuFromApi(restaurant: ApiRestaurant): MenuItem[] {
  return (restaurant.categories ?? []).flatMap((category) =>
    (category.menuItems ?? []).map((dish) =>
      toMenuItem({
        ...dish,
        categoryId: category.id,
        category: { id: category.id, name: category.name },
      }),
    ),
  )
}

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!']

const NAV_ITEMS: { id: View; label: string; Icon: typeof House }[] = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'favorites', label: 'Favorites', Icon: Heart },
  { id: 'feedback', label: 'Feedback', Icon: MessageCircle },
]
const CATEGORY_TRANSLATIONS: Record<string, { en: string; am: string }> = {
  All: { en: 'All', am: 'ሁሉንም' },
  Breakfast: { en: 'Breakfast', am: 'ቁርስ' },
  Lunch: { en: 'Lunch', am: 'ምሳ' },
  Snacks: { en: 'Snacks', am: 'መክሰስ' },
  Dinner: { en: 'Dinner', am: 'እራት' },
  Juices: { en: 'Juices', am: 'ጭማቂዎች' },
  HotDrinks: { en: 'Hot Drinks', am: 'ሞቅ ያሉ መጠጦች' },
  Drinks: { en: 'Drinks', am: 'መጠጦች' },
  Dessert: { en: 'Dessert', am: 'ጣፋጭ' },

}

/* ────────────────────────────────────────────────────────── */
interface DishCardProps {
  item: MenuItem
  isFavorite: boolean
  onToggleFavorite: (id: string) => void
  lang: Language
}

export function ChangePasswordModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [statusError, setStatusError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (newPassword !== confirmPassword) {
      setStatusError('New passwords do not match.')
      return
    }

    if (newPassword.length < 6) {
      setStatusError('Password must be at least 6 characters long.')
      return
    }

    setIsLoading(true)
    setStatusError('')

    try {
      const response = await fetch(`${API_ORIGIN}/api/admin/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })

      // The server always answers JSON, but never let a proxy/HTML error page
      // turn into a confusing parse error instead of the real message.
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || `Failed to update password (HTTP ${response.status})`)
      }

      // The panel closes this form and shows the confirmation as a toast.
      onSaved(data.message || 'Password changed successfully!')
    } catch (err) {
      console.error('[admin] password change failed:', err)
      setStatusError(err instanceof Error ? err.message : 'Failed to update password.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-xl font-bold text-stone-900">Change Admin Password</h3>
        <p className="mt-1 text-sm text-stone-500">Update your account login credentials.</p>

        {statusError && (
          <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-600">
            {statusError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-2 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-2 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-4 py-2 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-500 hover:bg-stone-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
            >
              {isLoading ? 'Updating...' : 'Save Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DishCard({ item, isFavorite, onToggleFavorite, lang }: DishCardProps) {
  const [hasImageError, setHasImageError] = useState(false)

  return (
    <article className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-stone-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-stone-900/10">
      {/* Top Image Container */}
      <div className="relative w-full overflow-hidden bg-gradient-to-br from-amber-100 via-orange-100 to-amber-200">
        {hasImageError ? (
          <div className="flex aspect-video w-full items-center justify-center">
            <UtensilsCrossed className="h-10 w-10 text-amber-500/60" strokeWidth={1.5} />
          </div>
        ) : (
          <img
            src={item.image}
            alt={lang === 'am' && item.nameAm ? item.nameAm : item.name}
            loading="lazy"
            onError={() => setHasImageError(true)}
            className="block h-auto w-full transition duration-500 group-hover:scale-105"
          />
        )}

        {/* Optional Tag / Badge */}
        {(item.tag || item.tagAm) && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-700 shadow-sm backdrop-blur-sm">
            {lang === 'am' && item.tagAm ? item.tagAm : item.tag}
          </span>
        )}

        {/* Favorite Star Button */}
        <button
          type="button"
          onClick={() => onToggleFavorite(item.id)}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`
          }
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition duration-200 hover:scale-110 active:scale-90"
        >
          <Star
            className={`h-[18px] w-[18px] ${
              isFavorite ? 'fill-amber-400 text-amber-500' : 'fill-transparent text-stone-400'
            }`}
          />
        </button>
      </div>

      {/* Card Body Content (Placed neatly below the image) */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold leading-snug text-stone-900">
            {lang === 'am' && item.nameAm ? item.nameAm : item.name}
          </h3>
          <span className="shrink-0 rounded-xl bg-amber-50 px-2.5 py-1 text-sm font-extrabold text-amber-700">
            {item.price.toLocaleString('en-US')}{' '}
            <span className="text-[10px] font-bold uppercase tracking-wide text-amber-600">
              {lang === 'am' ? 'ብር' : 'ETB'}
            </span>
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-stone-500">
          {lang === 'am' && item.descriptionAm ? item.descriptionAm : item.description}
        </p>
      </div>
    </article>
  )
}

/* ────────────────────────────────────────────────────────── */
/* Dish photo picker: local file + zoom / rotate / fit / Done */

/** Loads a photo from a local object URL so it can be drawn on a canvas. */
function loadPhotoImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const element = new Image()
    element.onload = () => resolve(element)
    element.onerror = () => reject(new Error('That file could not be read as an image.'))
    element.src = objectUrl
  })
}

/**
 * Draws the photo with its zoom + rotation.
 * The canvas has the photo's own shape, so zoom = 1 shows the whole photo
 * with no crop. Zoom > 1 crops in evenly around the centre.
 */
function drawAdjustedPhoto(
  image: HTMLImageElement,
  adjustment: { zoom: number; rotation: number },
  maxEdge: number,
): HTMLCanvasElement | null {
  const swapSides = Math.abs(Math.round(adjustment.rotation / 90)) % 2 === 1
  const rotatedWidth = swapSides ? image.naturalHeight : image.naturalWidth
  const rotatedHeight = swapSides ? image.naturalWidth : image.naturalHeight

  // Keep the photo's own shape; only very large photos are scaled down.
  const outScale = Math.min(1, maxEdge / Math.max(rotatedWidth, rotatedHeight))
  const outWidth = Math.max(1, Math.round(rotatedWidth * outScale))
  const outHeight = Math.max(1, Math.round(rotatedHeight * outScale))

  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight
  const context = canvas.getContext('2d')
  if (!context) return null

  const zoom = Math.max(1, adjustment.zoom)
  const scale = outScale * zoom

  context.translate(outWidth / 2, outHeight / 2)
  context.rotate((adjustment.rotation * Math.PI) / 180)
  context.scale(scale, scale)
  context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
  return canvas
}

/** Bakes the picked photo with its zoom + rotation, keeping its full shape. */
async function bakeAdjustedPhoto(
  file: File,
  adjustment: { zoom: number; rotation: number },
): Promise<File> {
  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await loadPhotoImage(objectUrl)
    const canvas = drawAdjustedPhoto(image, adjustment, 1600)
    if (!canvas) return file

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.92)
    })
    if (!blob) return file

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'dish'
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

interface DishImagePickerProps {
  label: string
  cancelLabel: string
  doneLabel: string
  /** Photo already stored on the dish. */
  currentImage?: string
  /** Photo the owner confirmed; uploaded when the dish is saved. */
  file: File | null
  onPick: (file: File | null) => void
}

function DishImagePicker({ label, cancelLabel, doneLabel, currentImage, file, onPick }: DishImagePickerProps) {
  const [draft, setDraft] = useState<File | null>(null)
  const [isAdjusting, setIsAdjusting] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [isPreparing, setIsPreparing] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [adjustedPreviewUrl, setAdjustedPreviewUrl] = useState('')

  const previewSource = draft ?? file

  useEffect(() => {
    if (!previewSource) {
      setPreviewUrl('')
      return
    }
    const url = URL.createObjectURL(previewSource)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [previewSource])

  /* Show the photo exactly as it will be saved: own shape, whole photo at zoom 1. */
  useEffect(() => {
    if (!isAdjusting || !draft) {
      setAdjustedPreviewUrl('')
      return
    }
    let cancelled = false
    let blobUrl = ''
    const sourceUrl = URL.createObjectURL(draft)
    loadPhotoImage(sourceUrl)
      .then((image) => {
        URL.revokeObjectURL(sourceUrl)
        if (cancelled) return
        const canvas = drawAdjustedPhoto(image, { zoom, rotation }, 720)
        if (!canvas) return
        canvas.toBlob((blob) => {
          if (cancelled || !blob) return
          blobUrl = URL.createObjectURL(blob)
          setAdjustedPreviewUrl(blobUrl)
        }, 'image/jpeg', 0.9)
      })
      .catch(() => URL.revokeObjectURL(sourceUrl))
    return () => {
      cancelled = true
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [draft, isAdjusting, zoom, rotation])

  const startAdjusting = (picked: File | null) => {
    if (!picked) return
    if (!/^image\//i.test(picked.type)) {
      alert('Please choose an image file (JPG, PNG, WEBP...).')
      return
    }
    setDraft(picked)
    setZoom(1)
    setRotation(0)
    setIsMaximized(false)
    setIsAdjusting(true)
  }

  const cancelAdjusting = () => {
    setIsAdjusting(false)
    setDraft(null)
    setIsMaximized(false)
    setZoom(1)
    setRotation(0)
  }

  const confirmAdjusting = async () => {
    if (!draft) return
    setIsPreparing(true)
    try {
      const prepared = await bakeAdjustedPhoto(draft, { zoom, rotation })
      onPick(prepared)
      setIsAdjusting(false)
      setDraft(null)
      setIsMaximized(false)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not prepare that photo.')
    } finally {
      setIsPreparing(false)
    }
  }

  const shownImage = previewUrl || currentImage || ''

  return (
    <div>
      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
        {label}
      </label>

      <div className="flex items-center gap-3">
        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 ring-1 ring-stone-200">
          {shownImage ? (
            <img src={shownImage} alt="" className="h-full w-full object-contain" />
          ) : (
            <div className="grid h-full w-full place-items-center text-stone-400">
              <ImagePlus className="h-6 w-6" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-sm font-bold text-stone-700 transition hover:border-amber-400 hover:bg-amber-50">
            <ImagePlus className="h-4 w-4" />
            {shownImage ? 'Change photo' : 'Choose photo'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const picked = event.target.files?.[0] ?? null
                event.target.value = ''
                startAdjusting(picked)
              }}
            />
          </label>
          <p className="mt-1 text-[11px] text-stone-500">
            Pick a photo from this device — the whole photo is kept. Zoom in to crop it.
          </p>
        </div>
      </div>

      {isAdjusting && previewUrl && (
        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/60 p-4 pb-24 backdrop-blur-sm">
          <div
            className={`max-h-[calc(100dvh-8rem)] w-full ${isMaximized ? 'max-w-3xl' : 'max-w-md'} overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6`}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-stone-900">Adjust photo</h4>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsMaximized((prev) => !prev)}
                  className="rounded-full bg-stone-100 p-2 text-stone-600 hover:bg-stone-200"
                  title={isMaximized ? 'Minimize preview' : 'Maximize preview'}
                >
                  {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={cancelAdjusting}
                  className="rounded-full bg-stone-100 p-2 text-stone-600 hover:bg-stone-200"
                  title={cancelLabel}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <img
                src={adjustedPreviewUrl || previewUrl}
                alt="Selected dish photo"
                className="block max-h-[55vh] w-auto max-w-full rounded-2xl bg-stone-100 object-contain ring-1 ring-stone-200"
              />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.min(3, Number((prev + 0.15).toFixed(2))))}
                className="flex flex-col items-center gap-1 rounded-xl bg-stone-100 py-2 text-[11px] font-bold text-stone-700 hover:bg-stone-200"
              >
                <ZoomIn className="h-4 w-4" /> Zoom in
              </button>
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.max(1, Number((prev - 0.15).toFixed(2))))}
                disabled={zoom <= 1}
                className="flex flex-col items-center gap-1 rounded-xl bg-stone-100 py-2 text-[11px] font-bold text-stone-700 hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomOut className="h-4 w-4" /> Zoom out
              </button>
              <button
                type="button"
                onClick={() => setRotation((prev) => (prev + 90) % 360)}
                className="flex flex-col items-center gap-1 rounded-xl bg-stone-100 py-2 text-[11px] font-bold text-stone-700 hover:bg-stone-200"
              >
                <RotateCw className="h-4 w-4" /> Rotate
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1)
                  setRotation(0)
                }}
                className="flex flex-col items-center gap-1 rounded-xl bg-stone-100 py-2 text-[11px] font-bold text-stone-700 hover:bg-stone-200"
              >
                <Minimize2 className="h-4 w-4" /> Fit
              </button>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={cancelAdjusting}
                className="w-full rounded-2xl bg-stone-100 py-3 text-sm font-bold text-stone-700 hover:bg-stone-200"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={confirmAdjusting}
                disabled={isPreparing}
                className="w-full rounded-2xl bg-stone-900 py-3 text-sm font-bold text-white hover:bg-stone-700 disabled:opacity-60"
              >
                {isPreparing ? 'Preparing…' : doneLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ────────────────────────────────────────────────────────── */

export default function App() {
  const [view, setView] = useState<View>('home')
  const [search, setSearch] = useState('')
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [passwordNotice, setPasswordNotice] = useState('')
  const [activeCategory, setActiveCategory] = useState<Category>('All')
  /* ── Language State & Translations Setup ── */
  const [lang, setLang] = useState<Language>(() => {
    try {
      return (localStorage.getItem(LANGUAGE_STORAGE_KEY) as Language) || 'en'
    } catch {
      return 'en'
    }
  })

  const t = TRANSLATIONS[lang]

  const toggleLanguage = (newLang: Language) => {
    setLang(newLang)
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, newLang)
    } catch {
      /* storage unavailable */
    }
  }
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const stored = window.localStorage.getItem(FAVORITES_STORAGE_KEY)
      const parsed: unknown = stored ? JSON.parse(stored) : []
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : []
    } catch {
      return []
    }
  })

  // Feedback state
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [customerName, setCustomerName] = useState('')
  const [comment, setComment] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)

  // Owner Dashboard state
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false)
  const [adminPassword, setAdminPassword] = useState('')
  const [adminAuthError, setAdminAuthError] = useState('')
  const [dishes, setDishes] = useState<MenuItem[]>(MENU_ITEMS)
  const [isEditing, setIsEditing] = useState(false)
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null)
  const [dishImageFile, setDishImageFile] = useState<File | null>(null)
  const [isSavingDish, setIsSavingDish] = useState(false)

  /* Load the menu from the API so the main site and the owner dashboard share
     one source of truth. MENU_ITEMS is only a fallback when the API is down. */
  const refreshMenu = async () => {
    try {
      // no-store: always read the database, never a cached copy of the menu.
      const res = await fetch(`${API_ORIGIN}/api/menu`, { cache: 'no-store' })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `Failed to load menu (HTTP ${res.status})`)
      }
      setDishes(menuFromApi(await res.json()))
    } catch (err) {
      console.error('[menu] load error:', err)
    }
  }

  useEffect(() => {
    void refreshMenu()

    // Customers keep their tab open, so pull fresh menu data when the tab is
    // shown/focused again and on a short poll. Owner CRUD also calls
    // refreshMenu() directly, which updates this same state instantly.
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refreshMenu()
    }

    document.addEventListener('visibilitychange', refreshWhenVisible)
    window.addEventListener('focus', refreshWhenVisible)
    // Unconditional poll: browsers throttle timers in background tabs, but the
    // handler above already refreshes the moment a hidden tab is shown again.
    const pollId = window.setInterval(() => {
      void refreshMenu()
    }, 20000)

    return () => {
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.removeEventListener('focus', refreshWhenVisible)
      window.clearInterval(pollId)
    }
  }, [])

  /* Listen to URL hash for hidden owner route (#owner) */
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.includes('owner')) {
        setView('owner')
      }
    }
    handleHashChange()
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])


  /* The password-change confirmation clears itself after 3 seconds */
  useEffect(() => {
    if (!passwordNotice) return
    const timer = window.setTimeout(() => setPasswordNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [passwordNotice])

  /* Persist favorites between visits */
  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites))
    } catch {
      /* storage unavailable */
    }
  }, [favorites])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    return dishes.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory
      const matchesSearch =
        query === '' ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      return matchesCategory && matchesSearch
    })
  }, [search, activeCategory, dishes])

  const favoriteItems = useMemo(
    () => dishes.filter((item) => favorites.includes(item.id)),
    [favorites, dishes],
  )

  const displayedRating = hoveredRating || rating

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((fav) => fav !== id) : [...prev, id],
    )
  }

  const navigateTo = (nextView: View) => {
    if (nextView === 'owner') {
      window.location.hash = 'owner'
    } else {
      if (window.location.hash) {
        window.history.pushState('', document.title, window.location.pathname + window.location.search)
      }
    }
    setView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetFilters = () => {
    setSearch('')
    setActiveCategory('All')
  }

  const handleFeedbackSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (rating === 0) return

    try {
      const response = await fetch(`${API_ORIGIN}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          customerName: customerName.trim() || undefined,
          comment: comment.trim() || undefined,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to submit feedback')
      }

      setIsSubmitted(true)
    } catch (error) {
      console.error('[feedback] submission error:', error)
      alert(error instanceof Error ? error.message : 'Could not submit feedback to the server.')
    }
  }

  const resetFeedback = () => {
    setIsSubmitted(false)
    setRating(0)
    setHoveredRating(0)
    setCustomerName('')
    setComment('')
  }

  /* Owner Authentication */
  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAdminAuthError('')

    try {
      const response = await fetch(`${API_ORIGIN}/api/admin/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      })

      if (!response.ok) {
        // Surface the lockout message; every other failure keeps the existing wording.
        const data = await response.json().catch(() => ({}))
        setAdminAuthError(
          response.status === 429 && typeof data.error === 'string'
            ? data.error
            : 'Invalid password. Please try again.',
        )
        return
      }

      setIsAdminAuthenticated(true)
      setAdminPassword('')
    } catch {
      setAdminAuthError('Invalid password. Please try again.')
    }
  }

  /* Owner CRUD Actions */
  const handleDeleteDish = async (id: string) => {
    if (!confirm('Are you sure you want to delete this dish?')) return

    try {
      const res = await fetch(`${API_ORIGIN}/api/menu/items/${id}`, {
        method: 'DELETE',
      })

      if (res.status === 404) {
        console.warn(`[dish] "${id}" is not on the server; refreshing the menu.`)
        await refreshMenu()
        return
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `Failed to delete dish (HTTP ${res.status})`)
      }

      setDishes((prev) => prev.filter((item) => item.id !== id))
      await refreshMenu()
    } catch (err) {
      console.error('[dish] delete error:', err)
      alert(err instanceof Error ? err.message : 'Error deleting dish.')
    }
  }

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem) return

    setIsSavingDish(true)
    try {
      // 1. Upload the picked photo first, so the dish stores its path.
      let uploadedPath: string | undefined
      let uploadedUrl: string | undefined

      if (dishImageFile) {
        const formData = new FormData()
        formData.append('file', dishImageFile)

        const uploadRes = await fetch(`${API_ORIGIN}/api/menu/items/upload`, {
          method: 'POST',
          body: formData,
        })

        if (!uploadRes.ok) {
          const errData = await uploadRes.json().catch(() => ({}))
          throw new Error(errData.error || `Photo upload failed (HTTP ${uploadRes.status})`)
        }

        const uploaded = (await uploadRes.json()) as { imagePath?: string; url?: string }
        uploadedPath = uploaded.imagePath
        uploadedUrl = uploaded.url || (uploadedPath ? resolveImage(uploadedPath) : undefined)
      }

      // 2. Save the dish with the stored photo path.
      const payload = {
        id: editingItem.id || undefined,
        name: editingItem.name,
        nameAm: editingItem.nameAm || undefined,
        description: editingItem.description || '',
        descriptionAm: editingItem.descriptionAm || undefined,
        price: Number(editingItem.price),
        image: uploadedUrl || editingItem.image || HERO_IMAGE,
        imagePath: uploadedPath || editingItem.imagePath,
        tag: editingItem.tag || undefined,
        tagAm: editingItem.tagAm || undefined,
        categoryName: editingItem.category || 'Breakfast',
      }

      const res = await fetch(`${API_ORIGIN}/api/menu/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || 'Failed to save dish')
      }

      const savedItem = toMenuItem(await res.json())
      const previousId = editingItem.id

      if (previousId) {
        // Replace by the id we sent, so the row updates even if the server
        // assigns/normalises the id in the response.
        setDishes((prev) => prev.map((d) => (d.id === previousId ? savedItem : d)))
      } else {
        setDishes((prev) => [savedItem, ...prev])
      }

      setIsEditing(false)
      setEditingItem(null)
      setDishImageFile(null)
      await refreshMenu()
    } catch (err) {
      console.error('[dish] save error:', err)
      alert(err instanceof Error ? err.message : 'Error saving dish.')
    } finally {
      setIsSavingDish(false)
    }
  }
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 font-sans">
      {/* ── Hero header (home) ─────────────────────────────── */}
      {view === 'home' && (
        <header className="relative overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${HERO_IMAGE}')` }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-stone-900/85 via-stone-900/60 to-stone-900/90"
            aria-hidden="true"
          />

          <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 pb-12 pt-12 text-center sm:px-6 sm:pt-14">
          {/* ── Language Switcher UI ─────────────────────────────── */}
            <div className="absolute right-4 top-4 flex items-center rounded-full bg-white/10 p-1 ring-1 ring-white/20 backdrop-blur-md sm:right-6 sm:top-6">
              <button
                type="button"
                onClick={() => toggleLanguage('en')}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  lang === 'en'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => toggleLanguage('am')}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  lang === 'am'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                አማርኛ
              </button>
            </div>
            {/* ────────────────────────────────────────────────────── */}
          
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-orange-500/30 ring-1 ring-white/20 sm:h-20 sm:w-20">
              <UtensilsCrossed className="h-8 w-8 text-white sm:h-10 sm:w-10" strokeWidth={2.2} />
            </div>

            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.35em] text-amber-300 sm:text-xs">
              {t.established} {RESTAURANT.established} · {t.bahirdar}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              {RESTAURANT.name}
            </h1>
            <p className="mt-3 font-display text-xl italic text-amber-200 sm:text-2xl">
              “{RESTAURANT.tagline}”
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/60 sm:text-sm">
              {RESTAURANT.subTagline}
            </p>

            {/* Live search */}
            <div className="relative mt-8 w-full max-w-xl">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label="Search the menu"
                className="w-full rounded-2xl bg-white py-4 pl-12 pr-12 text-sm font-medium text-stone-900 shadow-2xl shadow-black/30 outline-none ring-1 ring-white/40 placeholder:font-normal placeholder:text-stone-400 focus:ring-2 focus:ring-amber-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full bg-stone-100 p-1.5 text-stone-500 transition hover:bg-stone-200 hover:text-stone-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-white/70 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-300" /> {t.openDaily}
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-300 text-amber-300" /> 4.9 · {t.happyGuests}
              </span>
            </div>
          </div>
        </header>
      )}

      {/* ── Compact header (other views) ───────────────────── */}
      {view !== 'home' && (
        <header className="border-b border-stone-200/70 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500">
                <UtensilsCrossed className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight text-stone-900">
                  {RESTAURANT.name}
                </p>
                <p className="text-xs font-medium text-stone-500">{RESTAURANT.tagline}</p>
              </div>
            </div>

           {view === 'owner' && isAdminAuthenticated && (
  <div className="flex items-center gap-2">
    <button
                    type="button"
              onClick={() => setShowPasswordModal(true)}
              className="flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-200"
            >
              Change Password
            </button>
    <button
      type="button"
      onClick={() => {
        setIsAdminAuthenticated(false)
        navigateTo('home')
      }}
      className="flex items-center gap-1.5 rounded-full bg-stone-100 px-4 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-200"
    >
      <LogOut className="h-3.5 w-3.5" /> Exit Owner Panel
    </button>
  </div>
)}

{/* Render the modal when clicked */}
{showPasswordModal && (
  <ChangePasswordModal
    onClose={() => setShowPasswordModal(false)}
    onSaved={(message) => {
      setPasswordNotice(message)
      setShowPasswordModal(false)
    }}
  />
)}
          </div>
        </header>
      )}
{/* ── Main views ─────────────────────────────────────── */}
      <main className="flex-1 pb-28">
        {view === 'home' && (
          <section className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
            {/* Category pills */}
            <div className="scrollbar-hide -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              {CATEGORIES.map((category) => {
                // Dynamically get the translation for the category tab based on 'lang'
                const displayCategory = CATEGORY_TRANSLATIONS[category]?.[lang] || category

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                      activeCategory === category
                        ? 'bg-stone-900 text-white shadow-lg shadow-stone-900/20'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-amber-50 hover:text-amber-700 hover:ring-amber-200'
                    }`}
                  >
                    {displayCategory}
                  </button>
                )
              })}
            </div>

            {/* Section heading */}
            <div className="mt-6 flex items-end justify-between gap-4">
              <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
                {activeCategory === 'All' ? t.todaysMenu : activeCategory}
              </h2>
              <p className="shrink-0 text-sm font-medium text-stone-500">
                {filteredItems.length} {filteredItems.length === 1 ? t.dish : t.dishes}
              </p>
            </div>

            {/* Dish grid / empty state */}
            {filteredItems.length > 0 ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item) => (
                  <DishCard
                    key={item.id}
                    item={item}
                    isFavorite={favorites.includes(item.id)}
                    onToggleFavorite={toggleFavorite}
                    lang={lang}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50">
                  <Search className="h-6 w-6 text-amber-500" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-stone-900">{t.noDishesFound}</h3>
                <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">
                  {search.trim()
                    ? `We couldn't find anything matching “${search.trim()}”.`
                    : 'This category has no dishes right now.'}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-700"
                >
                  {t.showFullMenu}
                </button>
              </div>
            )}
          </section>
        )}

        {view === 'favorites' && (
          <section className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                  {t.yourFavorites}
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  {t.favoritesSub}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-700">
                {favoriteItems.length} {t.saved}
              </span>
            </div>

            {favoriteItems.length > 0 ? (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteItems.map((item) => (
                  <DishCard
                    key={item.id}
                    item={item}
                    isFavorite
                    onToggleFavorite={toggleFavorite}
                    lang={lang}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50">
                  <Heart className="h-6 w-6 text-amber-500" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-stone-900">{t.noFavoritesYet}</h3>
                <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">
                  {t.noFavoritesSub}
                </p>
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="mt-5 rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-700"
                >
                  {t.browseMenu}
                </button>
              </div>
            )}
          </section>
        )}

        {view === 'feedback' && (
          <section className="mx-auto w-full max-w-2xl px-4 pt-8 sm:px-6">
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-stone-900/5 ring-1 ring-stone-900/5 sm:p-8">
              {!isSubmitted ? (
                <form onSubmit={handleFeedbackSubmit}>
                  <div className="flex items-start gap-4">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50">
                      <Quote className="h-6 w-6 text-amber-500" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                        {t.shareExperience}
                      </h2>
                      <p className="mt-1 text-sm text-stone-500">
                        {t.feedbackSub}
                      </p>
                    </div>
                  </div>

                  {/* Star rating picker */}
                  <div className="mt-8 text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-stone-400">
                      {t.tapToRate}
                    </p>
                    <div
                      className="mt-3 flex justify-center gap-1.5"
                      onMouseLeave={() => setHoveredRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoveredRating(star)}
                          onFocus={() => setHoveredRating(star)}
                          onBlur={() => setHoveredRating(0)}
                          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          className="rounded-lg p-1 transition-transform duration-150 hover:scale-110"
                        >
                          <Star
                            className={`h-9 w-9 sm:h-10 sm:w-10 ${
                              star <= displayedRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-transparent text-stone-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <p
                      className={`mt-3 text-sm font-bold ${
                        rating > 0 ? 'text-amber-600' : 'text-stone-400'
                      }`}
                    >
                      {rating > 0
                        ? `${rating}/5 — ${RATING_LABELS[rating]}`
                        : t.selectRating}
                    </p>
                  </div>

                  {/* Optional name + comment */}
                  <div className="mt-7 space-y-4">
                    <div>
                      <label
                        htmlFor="feedback-name"
                        className="mb-1.5 block text-sm font-semibold text-stone-700"
                      >
                        {t.yourName}{' '}
                        <span className="font-normal text-stone-400">{t.optional}</span>
                      </label>
                      <input
                        id="feedback-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Sara"
                        maxLength={40}
                        className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="feedback-comment"
                        className="mb-1.5 block text-sm font-semibold text-stone-700"
                      >
                        {t.comment} <span className="font-normal text-stone-400">{t.optional}</span>
                      </label>
                      <textarea
                        id="feedback-comment"
                        rows={4}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={t.commentPlaceholder}
                        className="w-full resize-none rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={rating === 0}
                    className={`mt-6 flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-bold transition ${
                      rating === 0
                        ? 'cursor-not-allowed bg-stone-200 text-stone-400'
                        : 'bg-stone-900 text-white hover:bg-stone-700 active:scale-[0.99]'
                    }`}
                  >
                    <Send className="h-4 w-4" />
                    {t.submitReview}
                  </button>
                </form>
              ) : (
                /* Success confirmation */
                <div className="py-6 text-center">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100">
                    <Check className="h-8 w-8 text-emerald-600" strokeWidth={2.5} />
                  </div>
                  <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-stone-900">
                    {t.thankYou}{customerName.trim() ? `, ${customerName.trim()}` : ''}!
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-stone-500">
                    {t.reviewSent}{' '}
                    {comment.trim() ? 'We loved reading your note.' : 'It means a lot to our kitchen.'}
                  </p>
                  <div className="mt-4 flex justify-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-transparent text-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <button
                      type="button"
                      onClick={resetFeedback}
                      className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-700"
                    >
                      {t.sendAnother}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('home')}
                      className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-stone-700 ring-1 ring-stone-200 transition hover:bg-stone-50"
                    >
                      {t.backToMenu}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-6 text-center text-xs text-stone-400">
              Reviews are shared with our team privately — thank you for helping us improve.
            </p>
          </section>
        )}

        {view === 'owner' && (
          <section className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6">
            {!isAdminAuthenticated ? (
              /* Password Lock Screen */
              <div className="mx-auto max-w-md rounded-3xl bg-white p-8 shadow-2xl shadow-stone-900/10 ring-1 ring-stone-900/5">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                  <Lock className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-center text-2xl font-extrabold tracking-tight text-stone-900">
                  {t.ownerPortal}
                </h2>
                <p className="mt-1 text-center text-sm text-stone-500">
                  {t.enterPassword}
                </p>

                <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
                  <div>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter admin password..."
                      autoFocus
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-sm text-stone-900 outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
                    />
                  </div>

                  {adminAuthError && (
                    <p className="text-xs font-semibold text-rose-600 text-center">{adminAuthError}</p>
                  )}

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-900 px-6 py-4 text-sm font-bold text-white transition hover:bg-stone-700"
                  >
                    <ShieldCheck className="h-4 w-4" /> {t.unlockDashboard}
                  </button>
                </form>

                <a
                  href="#owner-recover"
                  className="mt-4 block text-center text-xs font-semibold text-stone-400 underline decoration-stone-300 underline-offset-2 transition hover:text-stone-700"
                >
                  Forgot password?
                </a>
              </div>
            ) : (
              /* Owner CRUD Dashboard */
              <div>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                      {t.menuManagement}
                    </h2>
                    <p className="text-sm text-stone-500">
                      Add, edit, or remove dishes for {RESTAURANT.name}.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem({ name: '', description: '', price: 0, image: '', category: 'Breakfast' })
                      setDishImageFile(null)
                      setIsEditing(true)
                    }}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-amber-600 shadow-lg shadow-amber-500/20"
                  >
                    <Plus className="h-4 w-4" /> {t.addNewDish}
                  </button>
                </div>

                {/* Edit / Add Modal */}
                {isEditing && (
                  <div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4 pb-24 backdrop-blur-sm">
                    <div className="max-h-[calc(100dvh-8rem)] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-stone-900">
                          {editingItem?.id ? t.editDish : t.addNewDish}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditing(false)
                            setEditingItem(null)
                          }}
                          className="rounded-full bg-stone-100 p-2 text-stone-500 hover:bg-stone-200"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <form onSubmit={handleSaveDish} className="mt-6 space-y-4">
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                            {t.dishName}
                          </label>
                          <input
                            type="text"
                            required
                            value={editingItem?.name || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                            placeholder="e.g. Doro Wat"
                            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                            {t.dishNameAm}
                          </label>
                          <input
                            type="text"
                            value={editingItem?.nameAm || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, nameAm: e.target.value })}
                            placeholder="e.g. ዶሮ ወጥ"
                            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                              {t.price}
                            </label>
                            <input
                              type="number"
                              required
                              min={0}
                              value={editingItem?.price || ''}
                              onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                              placeholder="e.g. 450"
                              className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                              {t.category}
                            </label>
                            <select
                              value={editingItem?.category || 'Breakfast'}
                              onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value as Category })}
                              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                            >
                              {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                            {t.description}
                          </label>
                          <textarea
                            rows={3}
                            value={editingItem?.description || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                            placeholder="Briefly describe ingredients or preparation..."
                            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                            {t.descriptionAm}
                          </label>
                          <textarea
                            rows={3}
                            value={editingItem?.descriptionAm || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, descriptionAm: e.target.value })}
                            placeholder="የምግቡን ግብዓቶች ወይም አዘገጃጀት በአጭሩ ይግለጹ..."
                            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                          />
                        </div>

                        <DishImagePicker
                          label={t.image}
                          cancelLabel={t.cancel}
                          doneLabel="Done"
                          currentImage={editingItem?.image || ''}
                          file={dishImageFile}
                          onPick={setDishImageFile}
                        />

                        <div className="mt-6 flex gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditing(false)
                              setEditingItem(null)
                            }}
                            className="w-full rounded-2xl bg-stone-100 py-3.5 text-sm font-bold text-stone-700 hover:bg-stone-200"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="submit"
                            disabled={isSavingDish}
                            className="w-full rounded-2xl bg-stone-900 py-3.5 text-sm font-bold text-white hover:bg-stone-700 disabled:opacity-60"
                          >
                            {isSavingDish ? 'Saving…' : t.saveDish}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Dishes Management Grid */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {dishes.map((dish) => (
                    <div
                      key={dish.id}
                      className="flex flex-col justify-between rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-900/5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700">
                            {dish.category}
                          </span>
                          <span className="font-extrabold text-stone-900">
                            {dish.price.toLocaleString('en-US')} ETB
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold text-stone-900">{dish.name}</h3>
                        <p className="mt-1 text-xs text-stone-500 line-clamp-2">{dish.description}</p>
                      </div>

                      <div className="mt-6 flex items-center gap-2 border-t border-stone-100 pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(dish)
                            setDishImageFile(null)
                            setIsEditing(true)
                          }}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-100 py-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-200"
                        >
                          <Pencil className="h-3.5 w-3.5" /> {t.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDish(dish.id)}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-50 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> {t.delete}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="bg-stone-900 text-stone-300">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500">
                <UtensilsCrossed className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-base font-extrabold text-white">{RESTAURANT.name}</p>
                <p className="font-display text-sm italic text-amber-300">
                  {RESTAURANT.tagline}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">
              {RESTAURANT.subTagline} — slow-cooked Ethiopian classics, fresh-pressed juices and
              ceremonial coffee, made fresh every day in Addis Ababa.
            </p>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-white">
              <Clock className="h-4 w-4 text-amber-400" /> Opening Hours
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {RESTAURANT.hours.map((slot) => (
                <li
                  key={slot.days}
                  className="flex justify-between gap-4 border-b border-white/5 pb-2"
                >
                  <span className="font-medium text-stone-300">{slot.days}</span>
                  <span className="text-stone-400">{slot.time}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-white">
              <MapPin className="h-4 w-4 text-amber-400" /> Find Us
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">{RESTAURANT.address}</p>
            <a
              href={`tel:${RESTAURANT.phone.replace(/\s/g, '')}`}
              className="mt-3 flex items-center gap-2 text-sm text-stone-300 transition hover:text-amber-300"
            >
              <Phone className="h-4 w-4 text-amber-400" /> {RESTAURANT.phone}
            </a>
            <p className="mt-3 text-xs text-stone-500">Cash · Mobile Money · Cards accepted</p>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 pb-24 pt-6 text-center text-xs text-stone-500 sm:px-6 sm:pb-6">
          {RESTAURANT.copyright} · Prices in Ethiopian Birr (ETB), inclusive of tax.
        </div>
      </footer>

      {/* ── Floating glassmorphism bottom nav ──────────────── */}
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-1.5 sm:pb-2"
      >
        <div className="flex items-center gap-1 rounded-full border border-white/50 bg-white/70 p-1.5 shadow-2xl shadow-stone-900/25 backdrop-blur-xl">
          {NAV_ITEMS.map(({ id, Icon }) => {
            const isActive = view === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex items-center gap-2 rounded-full px-3.5 py-2.5 text-[13px] font-bold transition-all duration-200 sm:px-5 sm:text-sm ${
                  isActive
                    ? 'bg-stone-900 text-white shadow-md shadow-stone-900/30'
                    : 'text-stone-500 hover:bg-white hover:text-stone-900'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] ${
                    isActive
                      ? id === 'favorites'
                        ? 'fill-amber-300 text-amber-300'
                        : 'text-amber-300'
                      : id === 'favorites' && favorites.length > 0
                        ? 'fill-rose-500 text-rose-500'
                        : ''
                  }`}
                />
                <span>{t[id]}</span>
                {id === 'favorites' && favorites.length > 0 && (
                  <span
                    className={`grid h-4 min-w-[16px] place-items-center rounded-full px-1 text-[10px] font-extrabold ${
                      isActive ? 'bg-amber-400 text-stone-900' : 'bg-stone-900 text-white'
                    }`}
                  >
                    {favorites.length}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Password-change confirmation. It only exists inside the owner panel, and
          the timer in App clears the message after 3 seconds. */}
      {view === 'owner' && isAdminAuthenticated && passwordNotice && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-24 z-[80] mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lg"
        >
          {passwordNotice}
        </div>
      )}
    </div>
  )
}
