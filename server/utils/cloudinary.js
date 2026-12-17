import { createError } from 'h3'

const cloudinaryImageUploadUrl = (cloudName) =>
  `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`

const cloudinaryImageDestroyUrl = (cloudName) =>
  `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`

export function requireCloudinaryConfig(config) {
  const cloudinaryCloudName = config.public?.cloudinaryCloudName
  const { cloudinaryApiKey, cloudinaryApiSecret } = config
  if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
    throw createError({
      statusCode: 503,
      statusMessage: 'The Cloudinary service is not configured.'
    })
  }

  return { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret }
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

export async function uploadCloudinaryImage(file, config) {
  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = requireCloudinaryConfig(config)
  const timestamp = String(Math.floor(Date.now() / 1000))
  const params = { folder: 'foodblog/posts', timestamp }
  const signature = await signCloudinaryParams(params, cloudinaryApiSecret)
  const formData = new FormData()

  formData.append('file', new Blob([file.data], { type: file.type }), file.filename)
  formData.append('api_key', cloudinaryApiKey)
  formData.append('folder', params.folder)
  formData.append('timestamp', timestamp)
  formData.append('signature', signature)

  const response = await fetch(cloudinaryImageUploadUrl(cloudinaryCloudName), {
    method: 'POST',
    body: formData
  })
  const result = await response.json()

  if (!response.ok || result.error) {
    throw createError({
      statusCode: 502,
      statusMessage: result.error?.message || 'Cloudinary could not upload the image.'
    })
  }

  if (!result.secure_url || !result.public_id) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Cloudinary returned incomplete image data.'
    })
  }

  return { secureUrl: result.secure_url, publicId: result.public_id }
}

export async function deleteCloudinaryImage(publicId, config) {
  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = requireCloudinaryConfig(config)
  const params = {
    invalidate: 'true',
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000))
  }
  const signature = await signCloudinaryParams(params, cloudinaryApiSecret)
  const formData = new URLSearchParams({
    ...params,
    api_key: cloudinaryApiKey,
    signature
  })
  const response = await fetch(cloudinaryImageDestroyUrl(cloudinaryCloudName), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData
  })
  const result = await response.json()

  if (!response.ok || !['ok', 'not found'].includes(result.result)) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Cloudinary could not delete the image.'
    })
  }
}
