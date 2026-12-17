<script setup>
import BlogPreview from '~/views/BlogPreview.vue'

definePageMeta({ name: 'BlogPreview', title: 'Blog Post Preview', requiresAuth: true })
</script>

<template>
  <BlogPreview />
</template>
