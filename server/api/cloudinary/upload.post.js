import { createError, defineEventHandler, readMultipartFormData } from 'h3'
import { requireFirebaseAdmin } from '../../utils/firebase-admin.js'
import { uploadCloudinaryImage } from '../../utils/cloudinary.js'

const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireFirebaseAdmin(event, config)
  const parts = await readMultipartFormData(event)
  const file = parts?.find(part => part.name === 'file' && part.filename)

  if (!file) {
    throw createError({ statusCode: 400, statusMessage: 'An image file is required.' })
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Choose a JPG, PNG, or WebP image.'
    })
  }
  if (file.data.byteLength > MAX_IMAGE_SIZE) {
    throw createError({
      statusCode: 413,
      statusMessage: 'The image must not exceed 10 MB.'
    })
  }

  return uploadCloudinaryImage(file, config)
})
