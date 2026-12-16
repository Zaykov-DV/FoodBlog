<template>
  <div class="create-post">
    <div class="create-post__container">
      <Modal v-if="postStore.blogPhotoPreview" modalSize="l'" @close-modal="closeBlogPhotoPreviewModal">
        <img :src="postStore.blogPhotoFileURL" :alt="postStore.blogPhotoFileURL"/>
      </Modal>
      <Loading v-if="loading"/>
      <div class="create-post__content">
        <div class="create-post__form">
          <div class="create-post__form-header">
            <input class="create-post__input" type="text" placeholder="Введите заголовок" v-model="blogTitle"/>
            <div class="create-post__uploader-wrapper">
              <label class="create-post__uploader-label" for="blog-photo">Загрузить обложку</label>
              <input class="create-post__uploader-input" type="file" ref="blogPhoto" id="blog-photo"
                     @change="fileChange" accept="image/png, image/jpeg"/>
              <button @click="openPreview" class="create-post__btn-preview"
                      :disabled="!postStore.blogPhotoFileURL"
                      :class="{ 'button-inactive': !postStore.blogPhotoFileURL }">
                Посмотреть обложку
              </button>
              <span>Выбранный файл: {{ postStore.blogPhotoName }}</span>
            </div>
          </div>
          <div class="create-post__description">
            <textarea class="create-post__textarea" name="descr" placeholder="Введите описание"
                      v-model="blogDescr"></textarea>
          </div>
          <div class="create-post__editor">
            <RichTextEditor v-model="blogHTML"/>
          </div>
          <div>
            <div class="create-post__select-wrapper">
              <span>Выберите категорию</span>
              <select class="create-post__select" v-model="selectedCategory">
                <option disabled value="0">Все категории</option>
                <option v-for="category in blogsStore.categories"
                        :key="category.id"
                        :value="category.id"
                        :selected="category.category">
                  {{ category.category }}
                </option>
              </select>
            </div>

            <div>
              <input class="create-post__input" type="number" placeholder="Введите время готовки"
                     v-model="blogCookingTime"/>
            </div>
          </div>
        </div>
        <div class="create-post__actions">
          <button @click="handlePreview" :class="{ 'button-inactive': !checkTerms }" :disabled="!checkTerms">Посмотреть
            превью
          </button>
          <button @click="uploadBlog" :class="{ 'button-inactive': !checkTerms || loading }" :disabled="!checkTerms || loading">Опубликовать
          </button>
        </div>
      </div>
    </div>
    <Modal v-if="modalActive" @close-modal="handlePreview" :modal-title="'Превью поста'" :modal-size="'xl'">
      <BlogPreview/>
    </Modal>
  </div>
</template>

<script setup>
definePageMeta({
  middleware: 'auth'
})

import Loading from "../components/UI/Loading";
import RichTextEditor from "../components/RichTextEditor.vue";
import db from "../firebase/firebaseInit";
import {ref, computed, onMounted} from 'vue'
import Modal from "../components/UI/Modal";
import BlogPreview from "./post-preview.vue";
import { useBlogsStore } from '@/stores/blogs-store'
import { useAuthUserStore } from '@/stores/auth-user'
import {usePostStore} from "@/stores/post-store";

const router = useRouter()
const blogsStore = useBlogsStore()
const postStore = usePostStore()
const authUserStore = useAuthUserStore()
const cloudinaryImages = useCloudinaryImages()

const blogPhoto = ref(null)
const modalActive = ref(false)
const file = ref(null)
const error = ref(null)
const loading = ref(null)
const closeBlogPhotoPreviewModal = () => {
  postStore.openPhotoPreview()
}

const handlePreview = () => {
  modalActive.value = !modalActive.value
}

const fileChange = (event) => {
  const selectedFile = event.target.files?.[0]
  if (!selectedFile) return

  file.value = selectedFile
  const fileName = selectedFile.name;
  postStore.fileNameChange(fileName)
  postStore.createFileURL(URL.createObjectURL(selectedFile))
}

const openPreview = () => {
  postStore.openPhotoPreview()
}

const clearPost = () => {
  postStore.clearBlogState()
}

const checkTerms = computed(() => true)

const uploadBlog = async () => {
  if (!checkTerms.value || !file.value) return

  loading.value = true
  let uploadedImage

  try {
    uploadedImage = await cloudinaryImages.uploadImage(file.value)
    const dataBase = db.collection('blogPosts').doc()

    try {
      await dataBase.set({
        blogID: dataBase.id,
        blogHTML: blogHTML.value,
        blogCoverPhoto: uploadedImage.url,
        blogCoverPhotoName: blogCoverPhotoName.value,
        blogCoverPhotoPublicId: uploadedImage.publicId,
        blogTitle: blogTitle.value,
        blogDescr: blogDescr.value,
        blogCookingTime: blogCookingTime.value,
        profileId: profileId.value,
        date: Date.now(),
        categoryID: selectedCategory.value,
        blogAuthor: authorName()
      })
    } catch (saveError) {
      try {
        await cloudinaryImages.deleteImage(uploadedImage.publicId)
      } catch (cleanupError) {
        console.error('Failed to remove the uploaded Cloudinary image after saving the post failed.', cleanupError)
      }
      throw saveError
    }

    await router.push({name: 'ViewBlog', params: {blogid: dataBase.id}})
    clearPost()
  } catch (uploadError) {
    console.error('Failed to publish the blog post.', uploadError)
    error.value = true
    setTimeout(() => {
      error.value = false
    }, 5000)
  } finally {
    loading.value = false
  }
}

const profileId = computed(() => {
  return authUserStore.profileId
})

const blogCoverPhotoName = computed(() => {
  return postStore.blogPhotoName
})

const selectedCategory = computed(
    {
      get() {
        return postStore.selectedCategory;
      },
      set(payload) {
        postStore.updateBlogCategory(payload)
      }
    }
)

const blogTitle = computed(
    {
      get() {
        return postStore.blogTitle;
      },
      set(payload) {
        postStore.updateBlogTitle(payload)
      },
    }
)

const blogDescr = computed(
    {
      get() {
        return postStore.blogDescr;
      },
      set(payload) {
        postStore.updateBlogDescr(payload)
      },
    }
)

const blogHTML = computed(
    {
      get() {
        return postStore.blogHTML;
      },
      set(payload) {
        postStore.newBlogPost(payload)
      },
    }
)

const blogCookingTime = computed(
    {
      get() {
        return postStore.blogCookingTime;
      },
      set(payload) {
        postStore.updateBlogCookingTime(payload)
      },
    }
)

const authorName = () => {
  return authUserStore.profileFirstName + ' ' + authUserStore.profileLastName
}

onMounted(() => {
  clearPost()
})
</script>

<style lang="scss">

.create-post {

  &__container {
    padding: 40px 80px 80px;
  }

  &__form {
    display: flex;
    flex-direction: column;
  }

  &__form-header {
    display: flex;
    align-items: center;
  }

  &__input {
    min-width: 300px;
    transition: all .5s ease-in-out;
    padding: 10px 4px;
    border: none;
    border-bottom: 1px solid #303030;
  }

  &__uploader-wrapper {
    margin-left: 20px;
  }

  &__uploader-label {
    @include P14;
    transition: all .5s ease-in-out;
    align-self: center;
    cursor: pointer;
    border-radius: 20px;
    padding: 12px 24px;
    color: #fff;
    background-color: #303030;
    text-decoration: none;
  }

  &__uploader-input {
    display: none;
  }

  &__btn-preview {
    margin: 0 20px;
  }

  &__textarea {
    width: 100%;
    height: 150px;
    line-height: 150%;
    resize: vertical;
    border: 1px solid rgba(0, 0, 0, 0.1);
    padding: 10px 15px;
  }

  &__description {
    margin: 20px 0;
  }

  &__editor {
    min-height: 40vh;
    display: flex;
    flex-direction: column;
    margin-bottom: 20px;
  }

  &__select-wrapper {
    display: flex;
    flex-direction: column;
    margin-bottom: 40px;
    width: 20%;
  }

  &__select {

  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 20px;

    // @TODO поправить роутер-линки
    a {
      margin: 0;
    }
  }
}

</style>
