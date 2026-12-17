import {createRemoteJWKSet, jwtVerify} from 'jose'

const firebaseKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
)

const jsonResponse = (body, status, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers
  }
})

const corsHeaders = (origin) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin'
})

const firestoreDocumentUrl = (projectId, collection, documentId) =>
  `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
  `/databases/(default)/documents/${collection}/${encodeURIComponent(documentId)}`

async function getDocument(url, idToken) {
  const response = await fetch(url, {
    headers: {Authorization: `Bearer ${idToken}`}
  })

  if (response.status === 404) return null
  if (!response.ok) throw new Error('Could not verify Firestore access.')
  return response.json()
}

async function signCloudinaryParams(params, apiSecret) {
  const canonicalParams = Object.entries(params)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('&')
  const message = new TextEncoder().encode(`${canonicalParams}${apiSecret}`)
  const digest = await crypto.subtle.digest('SHA-1', message)

  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function deleteCloudinaryImage(publicId, env) {
  const params = {
    invalidate: 'true',
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000))
  }
  const signature = await signCloudinaryParams(params, env.CLOUDINARY_API_SECRET)
  const formData = new URLSearchParams({
    ...params,
    api_key: env.CLOUDINARY_API_KEY,
    signature
  })

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME)}/image/destroy`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: formData
    }
  )
  const result = await response.json()

  if (!response.ok || !['ok', 'not found'].includes(result.result)) {
    throw new Error('Cloudinary refused to delete the image.')
  }
}

async function deletePost(request, env) {
  const authorization = request.headers.get('Authorization') || ''
  const idToken = authorization.match(/^Bearer (.+)$/i)?.[1]
  if (!idToken) return {status: 401, error: 'Sign in is required.'}

  let claims
  try {
    const verified = await jwtVerify(idToken, firebaseKeys, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID
    })
    claims = verified.payload
  } catch {
    return {status: 401, error: 'The Firebase session is invalid or expired.'}
  }

  if (typeof claims.sub !== 'string' || !claims.sub) {
    return {status: 401, error: 'The Firebase session has no user ID.'}
  }

  let body
  try {
    body = await request.json()
  } catch {
    return {status: 400, error: 'Invalid request body.'}
  }

  const {blogID, publicId} = body || {}
  if (
    typeof blogID !== 'string' || !blogID || blogID.length > 150 ||
    typeof publicId !== 'string' || !publicId || publicId.length > 255
  ) {
    return {status: 400, error: 'A valid post ID and Cloudinary public ID are required.'}
  }

  let profile
  let post
  try {
    ;[profile, post] = await Promise.all([
      getDocument(firestoreDocumentUrl(env.FIREBASE_PROJECT_ID, 'users', claims.sub), idToken),
      getDocument(firestoreDocumentUrl(env.FIREBASE_PROJECT_ID, 'blogPosts', blogID), idToken)
    ])
  } catch {
    return {status: 502, error: 'Could not verify the user and post in Firestore.'}
  }

  if (profile?.fields?.isAdmin?.booleanValue !== true) {
    return {status: 403, error: 'Administrator access is required.'}
  }

  if (post?.fields?.blogCoverPhotoPublicId?.stringValue !== publicId) {
    return {status: 409, error: 'The post does not reference this Cloudinary image.'}
  }

  try {
    await deleteCloudinaryImage(publicId, env)
  } catch {
    return {status: 502, error: 'Cloudinary could not delete the image; the post was not removed.'}
  }

  const deleteResponse = await fetch(
    firestoreDocumentUrl(env.FIREBASE_PROJECT_ID, 'blogPosts', blogID),
    {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${idToken}`}
    }
  )

  if (!deleteResponse.ok) {
    return {status: 502, error: 'The image was deleted, but Firestore could not remove the post.'}
  }

  return {status: 200, deleted: true}
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || ''
    const allowedOrigins = (env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim())
    if (!allowedOrigins.includes(origin)) {
      return jsonResponse({error: 'Origin is not allowed.'}, 403)
    }

    const headers = corsHeaders(origin)
    if (request.method === 'OPTIONS') {
      return new Response(null, {status: 204, headers})
    }

    const url = new URL(request.url)
    if (request.method !== 'POST' || url.pathname !== '/delete-post') {
      return jsonResponse({error: 'Not found.'}, 404, headers)
    }

    if (!env.FIREBASE_PROJECT_ID || !env.CLOUDINARY_CLOUD_NAME ||
        !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      return jsonResponse({error: 'The image deletion service is not configured.'}, 503, headers)
    }

    const result = await deletePost(request, env)
    const {status, ...body} = result
    return jsonResponse(body, status, headers)
  }
}
