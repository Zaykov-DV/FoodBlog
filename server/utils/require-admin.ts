import { createError, getHeader } from 'h3'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

async function getAdminApp(event) {
  const existingApp = getApps().find((app) => app.name === 'foodblog-cloudinary')
  if (existingApp) return existingApp

  const config = useRuntimeConfig(event)
  let serviceAccountJson = config.firebaseServiceAccountJson
  const serviceAccountPath = config.firebaseServiceAccountPath || process.env.FIREBASE_SERVICE_ACCOUNT_PATH

  if (!serviceAccountJson && serviceAccountPath) {
    serviceAccountJson = await readFile(path.resolve(serviceAccountPath), 'utf8')
  }
  if (!serviceAccountJson) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Firebase Admin credentials are not configured on the server.'
    })
  }

  let serviceAccount
  try {
    serviceAccount = JSON.parse(serviceAccountJson)
  } catch {
    throw createError({ statusCode: 500, statusMessage: 'Firebase Admin credentials are invalid JSON.' })
  }

  return initializeApp({
    credential: cert(serviceAccount)
  }, 'foodblog-cloudinary')
}

export async function requireAdmin(event) {
  const authorization = getHeader(event, 'authorization')
  const idToken = authorization?.match(/^Bearer (.+)$/i)?.[1]
  if (!idToken) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required.' })
  }

  const app = await getAdminApp(event)
  let decodedToken
  try {
    decodedToken = await getAuth(app).verifyIdToken(idToken)
  } catch {
    throw createError({ statusCode: 401, statusMessage: 'Invalid Firebase authentication token.' })
  }

  const profile = await getFirestore(app).collection('users').doc(decodedToken.uid).get()
  if (!profile.exists || profile.data()?.isAdmin !== true) {
    throw createError({ statusCode: 403, statusMessage: 'Administrator access required.' })
  }

  return decodedToken
}
