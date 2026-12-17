import firebase from 'firebase/compat/app'
import 'firebase/compat/auth'

const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const cloudName = process.env.VUE_APP_CLOUDINARY_CLOUD_NAME
const uploadPreset = process.env.VUE_APP_CLOUDINARY_UPLOAD_PRESET
const deleteEndpoint = process.env.VUE_APP_CLOUDINARY_DELETE_ENDPOINT

export async function uploadCloudinaryImage(file) {
  if (!cloudName || !uploadPreset) {
    throw new Error('Не настроены параметры загрузки Cloudinary.')
  }

  if (!(file instanceof File) || !ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Выберите изображение в формате JPG, PNG или WebP.')
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('Размер изображения не должен превышать 10 МБ.')
  }

  const formData = new FormData()

  formData.append('file', file)
  formData.append('upload_preset', uploadPreset)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData
  })
  const result = await response.json()

  if (!response.ok || result.error) {
    throw new Error(result.error?.message || 'Загрузка изображения в Cloudinary не удалась.')
  }

  if (!result.secure_url || !result.public_id) {
    throw new Error('Cloudinary вернул неполные данные изображения.')
  }

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id
  }
}

export async function deleteCloudinaryPost(post) {
  if (!deleteEndpoint) {
    throw new Error('Не настроен endpoint для удаления изображений Cloudinary.')
  }

  const user = firebase.auth().currentUser
  if (!user) {
    throw new Error('Войдите в аккаунт, чтобы удалить изображение.')
  }

  const response = await fetch(deleteEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      blogID: post.blogID,
      publicId: post.blogCoverPhotoPublicId
    })
  })

  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.error || 'Не удалось удалить изображение Cloudinary.')
  }
}
