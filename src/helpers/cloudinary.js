const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function uploadCloudinaryImage(file, idToken) {
  if (!(file instanceof File) || !ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Выберите изображение в формате JPG, PNG или WebP.')
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('Размер изображения не должен превышать 10 МБ.')
  }

  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch('/api/cloudinary/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
    body: formData
  })
  const result = await response.json()

  if (!response.ok || result.error) {
    throw new Error(result.statusMessage || result.message || 'Загрузка изображения в Cloudinary не удалась.')
  }

  if (!result.secureUrl || !result.publicId) {
    throw new Error('Cloudinary вернул неполные данные изображения.')
  }

  return {
    secureUrl: result.secureUrl,
    publicId: result.publicId
  }
}

export async function deleteCloudinaryPost(post, idToken) {
  const response = await fetch('/api/cloudinary/delete-post', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      blogID: post.blogID,
      publicId: post.blogCoverPhotoPublicId
    })
  })

  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.statusMessage || result.message || 'Не удалось удалить изображение Cloudinary.')
  }
}
