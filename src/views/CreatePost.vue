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
                     @change="fileChange" accept="image/png,image/jpeg,image/webp"/>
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
            <QuillEditor v-model:content="blogHTML" contentType="html" :modules="editorSettings" ref="editor"
                         placeholder="Напишите рецепт..." toolbar="full"
                         theme="snow"/>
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
          <button @click="uploadBlog" :class="{ 'button-inactive': !checkTerms }" :disabled="!checkTerms">Опубликовать
          </button>
        </div>
        <p v-if="error" class="create-post__error" role="alert">
          Не удалось опубликовать пост. Попробуйте ещё раз.
        </p>
      </div>
    </div>
    <Modal v-if="modalActive" @close-modal="handlePreview" :modal-title="'Превью поста'" :modal-size="'xl'">
      <BlogPreview/>
    </Modal>
  </div>
</template>

<script setup>
import Loading from "../components/UI/Loading";
import {QuillEditor} from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css';
import BlotFormatter from "@enzedonline/quill-blot-formatter2";
import {ref, computed, onMounted} from 'vue'
import {useRouter} from 'vue-router'
import Modal from "../components/UI/Modal";
import BlogPreview from "./BlogPreview";
import { useBlogsStore } from '@/stores/blogs-store'
import { useAuthUserStore } from '@/stores/auth-user'
import {usePostStore} from "@/stores/post-store";
import {uploadCloudinaryImage} from '@/helpers/cloudinary'

const router = useRouter()
const blogsStore = useBlogsStore()
const postStore = usePostStore()
const authUserStore = useAuthUserStore()
const { $db, $firebase } = useNuxtApp()

const editor = ref('')
const blogPhoto = ref(null)
const modalActive = ref(false)
const file = ref(null)
const error = ref(null)
const loading = ref(null)
const editorSettings = ref({
  name: 'blotFormatter2',
  module: BlotFormatter,
  options: {/* options */}
})


const closeBlogPhotoPreviewModal = () => {
  postStore.openPhotoPreview()
}

const handlePreview = () => {
  modalActive.value = !modalActive.value
}

const fileChange = () => {
  const selectedFile = blogPhoto.value.files[0]
  if (!selectedFile) return

  file.value = selectedFile
  const fileName = file.value.name;
  postStore.fileNameChange(fileName)
  postStore.createFileURL(URL.createObjectURL(file.value))
}

const openPreview = () => {
  postStore.openPhotoPreview()
}

const clearPost = () => {
  postStore.clearBlogState()
}

const checkTerms = computed(() => {
  return blogTitle.value.length !== 0 && typeof blogHTML.value === 'string' && blogHTML.value.length !== 0 && selectedCategory.value !== 0 && blogCookingTime.value
})

const uploadBlog = async () => {
  if (!checkTerms.value) {
    error.value = true
    setTimeout(() => {
      error.value = false
    }, 5000)
    return
  }

  error.value = false
  loading.value = true

  try {
    const dataBase = $db.collection('blogPosts').doc()
    const post = {
      blogID: dataBase.id,
      blogHTML: blogHTML.value,
      blogCoverPhoto: '',
      blogCoverPhotoName: '',
      blogCoverPhotoPublicId: '',
      blogTitle: blogTitle.value,
      blogDescr: blogDescr.value,
      blogCookingTime: blogCookingTime.value,
      profileId: profileId.value,
      date: Date.now(),
      categoryID: selectedCategory.value,
      blogAuthor: authorName()
    }

    if (file.value) {
      const user = $firebase.auth().currentUser
      if (!user) throw new Error('Sign in is required to upload an image.')
      const image = await uploadCloudinaryImage(file.value, await user.getIdToken())
      post.blogCoverPhoto = image.secureUrl
      post.blogCoverPhotoPublicId = image.publicId
    }

    await dataBase.set(post)
    await router.push({name: 'ViewBlog', params: {blogid: dataBase.id}})
    clearPost()
  } catch {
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
  editor.value.setHTML('')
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

  &__error {
    color: #c00;
    margin-top: 16px;
  }
}

.ql-container {
  flex: 1;
}
</style>
