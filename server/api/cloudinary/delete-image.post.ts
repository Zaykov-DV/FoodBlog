import { v2 as cloudinary } from 'cloudinary'
import { createError, defineEventHandler, readBody } from 'h3'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const body = await readBody(event)
  const publicId = body?.publicId
  if (typeof publicId !== 'string' || !/^(?:foodblog\/covers\/)?[0-9a-f-]{36}$/i.test(publicId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid Cloudinary public ID.' })
  }

  const config = useRuntimeConfig(event)
  if (!config.cloudinaryCloudName || !config.cloudinaryApiKey || !config.cloudinaryApiSecret) {
    throw createError({ statusCode: 500, statusMessage: 'Cloudinary is not configured.' })
  }

  cloudinary.config({
    cloud_name: config.cloudinaryCloudName,
    api_key: config.cloudinaryApiKey,
    api_secret: config.cloudinaryApiSecret,
    secure: true
  })

  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw createError({ statusCode: 502, statusMessage: 'Cloudinary could not delete the image.' })
  }

  return { deleted: result.result === 'ok' }
})
