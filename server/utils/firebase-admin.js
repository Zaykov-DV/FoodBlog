import { createError, getHeader } from 'h3'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const firebaseKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
)

const firestoreDocumentUrl = (projectId, collection, documentId) =>
  `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
  `/databases/(default)/documents/${collection}/${encodeURIComponent(documentId)}`

export async function getFirestoreDocument(projectId, collection, documentId, idToken) {
  let response
  try {
    response = await fetch(firestoreDocumentUrl(projectId, collection, documentId), {
      headers: { Authorization: `Bearer ${idToken}` }
    })
  } catch {
    throw createError({
      statusCode: 502,
      statusMessage: 'Could not verify access to Firestore.'
    })
  }

  if (response.status === 404) return null
  if (!response.ok) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Could not verify access to Firestore.'
    })
  }

  return response.json()
}

export async function requireFirebaseAdmin(event, config) {
  const authorization = getHeader(event, 'authorization') || ''
  const idToken = authorization.match(/^Bearer (.+)$/i)?.[1]
  if (!idToken) {
    throw createError({ statusCode: 401, statusMessage: 'Sign in is required.' })
  }

  let claims
  try {
    const verified = await jwtVerify(idToken, firebaseKeys, {
      issuer: `https://securetoken.google.com/${config.firebaseProjectId}`,
      audience: config.firebaseProjectId
    })
    claims = verified.payload
  } catch {
    throw createError({
      statusCode: 401,
      statusMessage: 'The Firebase session is invalid or expired.'
    })
  }

  if (typeof claims.sub !== 'string' || !claims.sub) {
    throw createError({ statusCode: 401, statusMessage: 'The Firebase session has no user ID.' })
  }

  const profile = await getFirestoreDocument(
    config.firebaseProjectId,
    'users',
    claims.sub,
    idToken
  )

  if (profile?.fields?.isAdmin?.booleanValue !== true) {
    throw createError({ statusCode: 403, statusMessage: 'Administrator access is required.' })
  }

  return idToken
}
