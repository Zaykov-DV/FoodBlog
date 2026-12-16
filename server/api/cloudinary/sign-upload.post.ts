import { randomUUID } from 'node:crypto'
import { v2 as cloudinary } from 'cloudinary'
import { createError, defineEventHandler } from 'h3'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const config = useRuntimeConfig(event)
  if (!config.cloudinaryCloudName || !config.cloudinaryApiKey || !config.cloudinaryApiSecret) {
    throw createError({ statusCode: 500, statusMessage: 'Cloudinary is not configured.' })
  }

  const params = {
    folder: 'foodblog/covers',
    public_id: randomUUID(),
    timestamp: Math.floor(Date.now() / 1000)
  }

  return {
    cloudName: config.cloudinaryCloudName,
    apiKey: config.cloudinaryApiKey,
    ...params,
    signature: cloudinary.utils.api_sign_request(params, config.cloudinaryApiSecret)
  }
})
