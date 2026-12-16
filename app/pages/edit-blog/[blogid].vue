<template>
  <div class="create-post">
    <div class="create-post__container">
      <Modal v-if="postStore.blogPhotoPreview" modalSize="l'" @close-modal="handlePreviewModal">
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
                     @change="fileChange" accept=".png, .jpg, ,jpeg"/>
              <button @click="handlePreviewModal" class="create-post__btn-preview"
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
                        :selected="selectedCategory">
                  {{ category.category }}
                </option>
              </select>
            </div>

            <div>
              <input class="create-post__input" type="number" placeholder="Введите время готовки"
                     v-model="postStore.blogCookingTime"/>
            </div>
          </div>
        </div>
        <div class="create-post__actions">
          <button @click="updateBlog" :class="{ 'button-inactive': !checkTerms }" :disabled="!checkTerms">Сохранить изменения</button>
          <Modal v-if="modalActive" @close-modal="handlePreview" :modal-title="'Превью поста'" :modal-size="'xl'" :class="{ 'button-inactive': !checkTerms }" :disabled="!checkTerms">
            <BlogPreview/>
          </Modal>
          <button @click="handlePreview">Посмотреть изменения</button>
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

import BlogPreview from "../post-preview.vue";
import RichTextEditor from "../../components/RichTextEditor.vue";
import Modal from "../../components/UI/Modal";
import Loading from "../../components/UI/Loading";
import firebase from "firebase/compat/app";
import "firebase/compat/storage";
import db from "../../firebase/firebaseInit";
import {ref, computed, onMounted} from 'vue'
import { useBlogsStore } from '@/stores/blogs-store'
import {usePostStore} from "@/stores/post-store";

const blogsStore = useBlogsStore()
const postStore = usePostStore()
const cloudinaryImages = useCloudinaryImages()

const router = useRouter()
const route = useRoute()

const file = ref(null)
const error = ref(null)
const loading = ref(null)
const routeID = ref(null)
const currentBlog = ref(null)
const blogPhoto = ref(null)
const modalActive = ref(false)


onMounted(async () => {
  routeID.value = route.params.blogid;
  currentBlog.value = blogsStore.blogPosts.filter((post) => {
    return post.blogID === routeID.value;
  });
  postStore.setBlogState(currentBlog.value[0])
})

const updateBlog = async () => {
  const dataBase = db.collection("blogPosts").doc(routeID.value);
  if (!checkTerms.value) {
    error.value = true
    setTimeout(() => {
      error.value = false
    }, 5000)
    return
  }

  loading.value = true
  let uploadedImage
  let postSaved = false
  const previousPublicId = postStore.blogPhotoPublicId
  const previousFileName = postStore.blogPhotoName

  try {
    if (file.value) uploadedImage = await cloudinaryImages.uploadImage(file.value)
    await updateDataBase(dataBase, uploadedImage)
    postSaved = true

    if (uploadedImage && previousPublicId) {
      await cloudinaryImages.deleteImage(previousPublicId)
    } else if (uploadedImage && previousFileName) {
      await firebase.storage().ref()
        .child(`documents/BlogCoverPhotos/${previousFileName}`)
        .delete()
    }

    await blogsStore.getPosts()
    await router.push({name: "ViewBlog", params: {blogid: dataBase.id}})
  } catch (updateError) {
    if (uploadedImage && !postSaved) {
      try {
        await cloudinaryImages.deleteImage(uploadedImage.publicId)
      } catch (cleanupError) {
        console.error('Failed to remove the uploaded Cloudinary image after updating the post failed.', cleanupError)
      }
    }
    console.error('Failed to update the blog post.', updateError)
    error.value = true
    setTimeout(() => {
      error.value = false
    }, 5000)
  } finally {
    loading.value = false
  }
}

const updateDataBase = async (db, uploadedImage) => {
  const updatedPost = {
    blogHTML: blogHTML.value,
    blogCoverPhotoName: uploadedImage ? postStore.blogPhotoName : blogCoverPhotoName.value,
    blogTitle: blogTitle.value,
    blogDescr: blogDescr.value,
    blogCookingTime: blogCookingTime.value,
    categoryID: selectedCategory.value,
  }

  if (uploadedImage) {
    updatedPost.blogCoverPhoto = uploadedImage.url
    updatedPost.blogCoverPhotoPublicId = uploadedImage.publicId
  }

  await db.update(updatedPost)
}

// computed
const checkTerms = computed(() => {
  return blogTitle.value.length !== 0 && blogHTML.value.length !== 0 && selectedCategory.value !== 0 && blogCookingTime.value
})

const blogCoverPhotoName = computed(() => {
  return postStore.blogPhotoName
})

const blogCoverPhotoUrl = computed(() => {
  return postStore.blogPhotoFileURL
})

const blogTitle = computed({
  get() {
    return postStore.blogTitle;
  },
  set(payload) {
    postStore.updateBlogTitle(payload);
  },
})

const blogDescr = computed({
  get() {
    return postStore.blogDescr;
  },
  set(payload) {
    postStore.updateBlogDescr(payload);
  },
})

const blogHTML = computed({
  get() {
    return postStore.blogHTML;
  },
  set(payload) {
    postStore.newBlogPost(payload);
  },
})

const selectedCategory = computed({
  get() {
    return postStore.selectedCategory;
  },
  set(payload) {
    postStore.updateBlogCategory(payload);
  }
})

const blogCookingTime = computed({
  get() {
    return postStore.blogCookingTime;
  },
  set(payload) {
    postStore.updateBlogCookingTime(payload);
  },
})

// methods
const handlePreviewModal = () => {
  postStore.openPhotoPreview()
}
const handlePreview = () => {
  modalActive.value = !modalActive.value
}
const fileChange = () => {
  file.value = blogPhoto.value.files[0];
  const fileName = file.value.name;
  postStore.fileNameChange(fileName)
  postStore.createFileURL(URL.createObjectURL(file.value))
}
</script>
