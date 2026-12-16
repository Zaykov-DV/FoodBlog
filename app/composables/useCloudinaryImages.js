import { getAuth } from 'firebase/auth'
import '../firebase/firebaseInit'

const maxImageSizeBytes = 10 * 1024 * 1024

export function useCloudinaryImages() {
  async function getAccessToken() {
    const user = getAuth().currentUser
    if (!user) throw new Error('Войдите в аккаунт для загрузки изображений.')
    return user.getIdToken()
  }

  async function uploadImage(file) {
    if (!file.type.startsWith('image/')) {
      throw new Error('Можно загружать только изображения.')
    }
    if (file.size > maxImageSizeBytes) {
      throw new Error('Размер изображения не должен превышать 10 МБ.')
    }

    const accessToken = await getAccessToken()
    const signedParams = await $fetch('/api/cloudinary/sign-upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` }
    })

    const formData = new FormData()
    formData.append('file', file)
    formData.append('api_key', signedParams.apiKey)
    formData.append('timestamp', String(signedParams.timestamp))
    formData.append('folder', signedParams.folder)
    formData.append('public_id', signedParams.public_id)
    formData.append('signature', signedParams.signature)

    const result = await $fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signedParams.cloudName)}/image/upload`,
      { method: 'POST', body: formData }
    )

    return {
      url: result.secure_url,
      publicId: result.public_id
    }
  }

  async function deleteImage(publicId) {
    const accessToken = await getAccessToken()
    return await $fetch('/api/cloudinary/delete-image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: { publicId }
    })
  }

  return { uploadImage, deleteImage }
}
