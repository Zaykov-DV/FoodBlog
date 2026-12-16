<template>
  <div class="rich-text-editor">
    <div class="rich-text-editor__toolbar" role="toolbar" aria-label="Форматирование текста">
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('bold') }"
              :disabled="!editor" aria-label="Жирный" title="Жирный" @click="editor?.chain().focus().toggleBold().run()">
        B
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('italic') }"
              :disabled="!editor" aria-label="Курсив" title="Курсив" @click="editor?.chain().focus().toggleItalic().run()">
        I
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('underline') }"
              :disabled="!editor" aria-label="Подчеркнутый" title="Подчеркнутый"
              @click="editor?.chain().focus().toggleUnderline().run()">
        U
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('strike') }"
              :disabled="!editor" aria-label="Зачеркнутый" title="Зачеркнутый"
              @click="editor?.chain().focus().toggleStrike().run()">
        S
      </button>
      <span class="rich-text-editor__separator" aria-hidden="true"></span>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('heading', { level: 2 }) }"
              :disabled="!editor" aria-label="Заголовок 2" title="Заголовок 2"
              @click="editor?.chain().focus().toggleHeading({ level: 2 }).run()">
        H2
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('heading', { level: 3 }) }"
              :disabled="!editor" aria-label="Заголовок 3" title="Заголовок 3"
              @click="editor?.chain().focus().toggleHeading({ level: 3 }).run()">
        H3
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('bulletList') }"
              :disabled="!editor" aria-label="Маркированный список" title="Маркированный список"
              @click="editor?.chain().focus().toggleBulletList().run()">
        •
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('orderedList') }"
              :disabled="!editor" aria-label="Нумерованный список" title="Нумерованный список"
              @click="editor?.chain().focus().toggleOrderedList().run()">
        1.
      </button>
      <button type="button" class="rich-text-editor__tool" :class="{ 'is-active': editor?.isActive('blockquote') }"
              :disabled="!editor" aria-label="Цитата" title="Цитата"
              @click="editor?.chain().focus().toggleBlockquote().run()">
        Цитата
      </button>
      <span class="rich-text-editor__separator" aria-hidden="true"></span>
      <button type="button" class="rich-text-editor__tool"
              :class="{ 'is-active': editor?.isActive({ textAlign: 'left' }) }"
              :disabled="!editor" aria-label="По левому краю" title="По левому краю"
              @click="editor?.chain().focus().setTextAlign('left').run()">
        Л
      </button>
      <button type="button" class="rich-text-editor__tool"
              :class="{ 'is-active': editor?.isActive({ textAlign: 'center' }) }"
              :disabled="!editor" aria-label="По центру" title="По центру"
              @click="editor?.chain().focus().setTextAlign('center').run()">
        Ц
      </button>
      <button type="button" class="rich-text-editor__tool"
              :class="{ 'is-active': editor?.isActive({ textAlign: 'right' }) }"
              :disabled="!editor" aria-label="По правому краю" title="По правому краю"
              @click="editor?.chain().focus().setTextAlign('right').run()">
        П
      </button>
      <span class="rich-text-editor__separator" aria-hidden="true"></span>
      <button type="button" class="rich-text-editor__tool" :disabled="!editor" aria-label="Добавить ссылку"
              title="Добавить ссылку" @click="setLink">
        Ссылка
      </button>
      <button type="button" class="rich-text-editor__tool" :disabled="!editor" aria-label="Добавить изображение"
              title="Добавить изображение" @click="addImage">
        Фото
      </button>
      <span class="rich-text-editor__separator" aria-hidden="true"></span>
      <button type="button" class="rich-text-editor__tool" :disabled="!editor || !editor.can().undo()"
              aria-label="Отменить" title="Отменить" @click="editor?.chain().focus().undo().run()">
        ↶
      </button>
      <button type="button" class="rich-text-editor__tool" :disabled="!editor || !editor.can().redo()"
              aria-label="Повторить" title="Повторить" @click="editor?.chain().focus().redo().run()">
        ↷
      </button>
    </div>
    <ClientOnly>
      <EditorContent class="rich-text-editor__body" :editor="editor"/>
    </ClientOnly>
  </div>
</template>

<script setup>
import { watch } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'

const model = defineModel({ type: String, default: '' })

const editor = useEditor({
  content: model.value,
  immediatelyRender: false,
  extensions: [
    StarterKit.configure({ link: { openOnClick: false } }),
    Image.configure({ inline: true, resize: { enabled: true } }),
    TextAlign.configure({ types: ['heading', 'paragraph'] })
  ],
  editorProps: {
    attributes: {
      class: 'rich-text-editor__content',
      'aria-label': 'Текст публикации'
    }
  },
  onUpdate: ({ editor }) => {
    model.value = editor.getHTML()
  }
})

watch([model, editor], ([value, currentEditor]) => {
  if (currentEditor && currentEditor.getHTML() !== value) {
    currentEditor.commands.setContent(value || '', { emitUpdate: false })
  }
})

function setLink() {
  if (!editor.value) return

  const currentHref = editor.value.getAttributes('link').href || ''
  const href = window.prompt('Введите адрес ссылки', currentHref)
  if (href === null) return

  if (!href.trim()) {
    editor.value.chain().focus().unsetLink().run()
    return
  }

  editor.value.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run()
}

function addImage() {
  if (!editor.value) return

  const src = window.prompt('Введите URL изображения')
  if (src?.trim()) editor.value.chain().focus().setImage({ src: src.trim() }).run()
}
</script>

<style scoped lang="scss">
.rich-text-editor {
  border: 1px solid #ccc;
  background: #fff;
}

.rich-text-editor__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border-bottom: 1px solid #ccc;
}

.rich-text-editor__tool {
  min-width: 32px;
  min-height: 32px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;

  &:hover:not(:disabled),
  &.is-active {
    background: #e8e8e8;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
}

.rich-text-editor__separator {
  width: 1px;
  height: 24px;
  margin: 0 4px;
  background: #ccc;
}

.rich-text-editor__body {
  min-height: 300px;
}

.rich-text-editor__content {
  min-height: 300px;
  padding: 12px 15px;
  outline: none;

  :deep(p) {
    margin: 0 0 1em;
  }

  :deep(img) {
    max-width: 100%;
  }
}
</style>
