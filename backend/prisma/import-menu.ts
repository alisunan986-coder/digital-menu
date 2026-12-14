/**
 * One-time import of the curated menu in `src/data/menuData.ts` into the database,
 * so the website and the owner dashboard can share one source of truth.
 *
 * Dishes are inserted with the same ids the web app uses, and rows that already
 * exist are left untouched — re-running never overwrites owner edits.
 *
 * The frontend module lives in an ESM package (`"type": "module"` in the root
 * package.json) while this backend is CommonJS, so it is transpiled to a
 * temporary .cjs module before being loaded. No copy of the menu is kept here.
 *
 * Run from `backend/`: npm run menu:import
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { PrismaClient } from '@prisma/client'
import ts from 'typescript'

interface BundledDish {
  id: string
  name: string
  nameAm?: string
  description: string
  descriptionAm?: string
  price: number
  image: string
  tag?: string | null
  tagAm?: string | null
  category: string
}

interface BundledMenu {
  MENU_ITEMS: BundledDish[]
  RESTAURANT: {
    name: string
    phone: string
    tagline: string
    subTagline: string
    address: string
    hours: unknown
  }
}

function loadBundledMenu(): BundledMenu {
  const sourcePath = path.resolve(__dirname, '../../frontend/src/data/menuData.ts')
    const { outputText } = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: sourcePath,
  })

  const tempPath = path.resolve(__dirname, '.menu-data.tmp.cjs')
  writeFileSync(tempPath, outputText)

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require(tempPath) as BundledMenu
  } finally {
    rmSync(tempPath, { force: true })
  }
}

const prisma = new PrismaClient()

async function main(): Promise<void> {
  const bundled = loadBundledMenu()
  const restaurantInfo = bundled.RESTAURANT

  let restaurant = await prisma.restaurant.findFirst({ orderBy: { createdAt: 'asc' } })

  if (!restaurant) {
    restaurant = await prisma.restaurant.create({
      data: {
        slug: 'taem-kitchen',
        name: restaurantInfo.name,
        phone: restaurantInfo.phone,
        tagline: restaurantInfo.tagline,
        subTagline: restaurantInfo.subTagline,
        hours: JSON.stringify(restaurantInfo.hours),
        location: restaurantInfo.address,
      },
    })
    console.log(`[menu:import] created restaurant "${restaurant.name}" (${restaurant.slug})`)
  }

  const categoryIds = new Map<string, string>()
  let created = 0
  let skipped = 0

  for (const item of bundled.MENU_ITEMS) {
    let categoryId = categoryIds.get(item.category)

    if (!categoryId) {
      let category = await prisma.category.findFirst({
        where: { name: item.category, restaurantId: restaurant.id },
      })
      if (!category) {
        category = await prisma.category.create({
          data: { name: item.category, restaurantId: restaurant.id },
        })
      }
      categoryId = category.id
      categoryIds.set(item.category, categoryId)
    }

    const existing = await prisma.menuItem.findUnique({ where: { id: item.id } })
    if (existing) {
      skipped += 1
      continue
    }

    await prisma.menuItem.create({
      data: {
        id: item.id,
        name: item.name,
        nameAm: item.nameAm ?? null,
        description: item.description,
        descriptionAm: item.descriptionAm ?? null,
        price: item.price,
        image: item.image,
        tag: item.tag ?? null,
        tagAm: item.tagAm ?? null,
        categoryId,
      },
    })
    created += 1
  }

  console.log(`[menu:import] ${created} dish(es) created, ${skipped} already present (untouched).`)
}

main()
  .catch((error) => {
    console.error('[menu:import] failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
