import { createError, defineEventHandler, readBody } from 'h3'
import { deleteCloudinaryImage } from '../../utils/cloudinary.js'
import { getFirestoreDocument, requireFirebaseAdmin } from '../../utils/firebase-admin.js'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const idToken = await requireFirebaseAdmin(event, config)
  const body = await readBody(event)
  const { blogID, publicId } = body || {}

  if (
    typeof blogID !== 'string' || !blogID || blogID.length > 150 ||
    typeof publicId !== 'string' || !publicId || publicId.length > 255
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A valid post ID and Cloudinary public ID are required.'
    })
  }

  const post = await getFirestoreDocument(
    config.firebaseProjectId,
    'blogPosts',
    blogID,
    idToken
  )
  if (post?.fields?.blogCoverPhotoPublicId?.stringValue !== publicId) {
    throw createError({
      statusCode: 409,
      statusMessage: 'The post does not reference this Cloudinary image.'
    })
  }

  await deleteCloudinaryImage(publicId, config)

  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.firebaseProjectId)}` +
    `/databases/(default)/documents/blogPosts/${encodeURIComponent(blogID)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` }
    }
  )

  if (!response.ok) {
    throw createError({
      statusCode: 502,
      statusMessage: 'The image was deleted, but Firestore could not remove the post.'
    })
  }

  return { deleted: true }
})
