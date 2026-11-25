/**
 * Recover a forgotten owner password.
 *
 * The owner password lives as a bcrypt hash on the single Restaurant row. Once
 * the owner changes it in the panel, that hash is the ONLY accepted credential
 * — ADMIN_PASSWORD in .env is bootstrap-only and is ignored from then on. If
 * the password is forgotten, this script writes a fresh hash.
 *
 * Run from `backend/`:
 *   npm run password:reset                        # generate a temporary password
 *   npm run password:reset -- "my-new-password"   # set an exact password
 *
 * Then sign in at #owner and change it again from the panel.
 */
import { randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import 'dotenv/config'

/** Same cost as the interactive change-password route in server.ts. */
const SALT_ROUNDS = 10
/** Must match the minimum the change-password route enforces. */
const MIN_LENGTH = 6
/** Readable and unambiguous: no 0/O/1/l/I. */
const TEMPORARY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

function generateTemporaryPassword(): string {
  const bytes = randomBytes(12)
  let password = ''
  for (const byte of bytes) {
    password += TEMPORARY_ALPHABET[byte % TEMPORARY_ALPHABET.length]
  }
  return password
}

async function main(): Promise<void> {
  const prisma = new PrismaClient()

  try {
    const requested = process.argv[2]?.trim() ?? ''
    if (requested !== '' && requested.length < MIN_LENGTH) {
      console.error(`Password must be at least ${MIN_LENGTH} characters long.`)
      process.exitCode = 1
      return
    }

    const restaurant = await prisma.restaurant.findFirst()
    if (!restaurant) {
      console.error(
        'No Restaurant row found in the database. Start the backend once so it creates the row, then run this again.',
      )
      process.exitCode = 1
      return
    }

    const generates = requested === ''
    const password = generates ? generateTemporaryPassword() : requested

    await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: { password: await bcrypt.hash(password, SALT_ROUNDS) },
    })

    console.log('Owner password reset successfully.')
    if (generates) console.log(`Temporary password: ${password}`)
    console.log('Sign in at #owner with this password, then change it under "Change Password".')
    console.log('The previous password no longer works.')
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error: unknown) => {
  console.error('Password reset failed:', error)
  process.exitCode = 1
})
