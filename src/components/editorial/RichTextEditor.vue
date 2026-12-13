<script setup lang="ts">
import { shallowRef, watch } from "vue";
import { useEditor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import {
  Bold,
  CodeXml,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  TableCellsMerge,
  TableProperties,
  Trash2,
  Underline,
  Undo2,
} from "lucide-vue-next";

const props = defineProps<{
  modelValue: string;
  label: string;
  readonly?: boolean;
}>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const sourceMode = shallowRef(false);

function editorAttributes() {
  return {
    role: "textbox",
    "aria-label": props.label,
    "aria-multiline": "true",
    "aria-readonly": String(!!props.readonly),
    class: "rich-content",
  };
}

const editor = useEditor({
  extensions: [StarterKit, Image.configure({ inline: true }), TableKit],
  content: props.modelValue || "",
  editable: !props.readonly,
  editorProps: { attributes: editorAttributes() },
  onUpdate: ({ editor }) => emit("update:modelValue", editor.getHTML()),
});
watch(
  () => props.modelValue,
  (value) => {
    if (!sourceMode.value && editor.value && editor.value.getHTML() !== value)
      editor.value.commands.setContent(value || "", { emitUpdate: false });
  },
);
watch([() => props.readonly, () => props.label], () => {
  editor.value?.setEditable(!props.readonly, false);
  editor.value?.setOptions({ editorProps: { attributes: editorAttributes() } });
});

const toolGroups = [
  [
    {
      name: "Gras",
      icon: Bold,
      action: () => editor.value?.chain().focus().toggleBold().run(),
    },
    {
      name: "Italique",
      icon: Italic,
      action: () => editor.value?.chain().focus().toggleItalic().run(),
    },
    {
      name: "Souligné",
      icon: Underline,
      action: () => editor.value?.chain().focus().toggleUnderline().run(),
    },
    {
      name: "Barré",
      icon: Strikethrough,
      action: () => editor.value?.chain().focus().toggleStrike().run(),
    },
  ],
  [
    {
      name: "Titre",
      icon: Heading2,
      action: () =>
        editor.value?.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      name: "Sous-titre",
      icon: Heading3,
      action: () =>
        editor.value?.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      name: "Liste",
      icon: List,
      action: () => editor.value?.chain().focus().toggleBulletList().run(),
    },
    {
      name: "Numérotation",
      icon: ListOrdered,
      action: () => editor.value?.chain().focus().toggleOrderedList().run(),
    },
    {
      name: "Citation",
      icon: Quote,
      action: () => editor.value?.chain().focus().toggleBlockquote().run(),
    },
    {
      name: "Séparateur",
      icon: Minus,
      action: () => editor.value?.chain().focus().setHorizontalRule().run(),
    },
  ],
  [
    {
      name: "Lien",
      icon: Link2,
      action: () => {
        const url = window.prompt("Adresse du lien (https:// ou mailto:)");
        if (url && /^(https?:\/\/|mailto:)/i.test(url))
          editor.value?.chain().focus().setLink({ href: url }).run();
      },
    },
    {
      name: "Image par URL",
      icon: ImagePlus,
      action: () => {
        const url = window.prompt("Adresse de l’image (https://)");
        if (url && /^https?:\/\//i.test(url))
          editor.value?.chain().focus().setImage({ src: url }).run();
      },
    },
  ],
  [
    {
      name: "Insérer un tableau",
      icon: Table2,
      action: () =>
        editor.value
          ?.chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    },
    {
      name: "Ajouter une ligne",
      icon: TableCellsMerge,
      action: () => editor.value?.chain().focus().addRowAfter().run(),
    },
    {
      name: "Ajouter une colonne",
      icon: TableProperties,
      action: () => editor.value?.chain().focus().addColumnAfter().run(),
    },
    {
      name: "Supprimer le tableau",
      icon: Trash2,
      action: () => editor.value?.chain().focus().deleteTable().run(),
    },
  ],
  [
    {
      name: "Annuler la dernière action",
      icon: Undo2,
      action: () => editor.value?.chain().focus().undo().run(),
    },
    {
      name: "Rétablir",
      icon: Redo2,
      action: () => editor.value?.chain().focus().redo().run(),
    },
  ],
];

function showSource(show: boolean) {
  if (!show && sourceMode.value)
    editor.value?.commands.setContent(props.modelValue || "", {
      emitUpdate: false,
    });
  sourceMode.value = show;
}
</script>

<template>
  <div class="bo-rich-editor" :class="{ 'is-readonly': readonly }">
    <div class="bo-rich-header">
      <div
        class="bo-rich-modes"
        role="group"
        :aria-label="`Affichage · ${label}`"
      >
        <button
          type="button"
          :aria-pressed="!sourceMode"
          @click="showSource(false)"
        >
          <Eye :size="16" aria-hidden="true" />
          {{ readonly ? "Aperçu" : "Éditeur visuel" }}
        </button>
        <button
          type="button"
          :aria-pressed="sourceMode"
          @click="showSource(true)"
        >
          <CodeXml :size="16" aria-hidden="true" />
          Code HTML
        </button>
      </div>
    </div>
    <div
      v-if="!readonly && !sourceMode"
      role="group"
      :aria-label="`Mise en forme : ${label}`"
      class="bo-rich-toolbar"
    >
      <div
        v-for="group in toolGroups"
        :key="group[0].name"
        class="bo-rich-tool-group"
      >
        <button
          v-for="tool in group"
          :key="tool.name"
          type="button"
          :aria-label="tool.name"
          :title="tool.name"
          @mousedown.prevent
          @click="tool.action"
        >
          <component :is="tool.icon" :size="16" aria-hidden="true" />
        </button>
      </div>
    </div>
    <textarea
      v-if="sourceMode"
      class="bo-rich-source"
      :aria-label="`Code HTML : ${label}`"
      :value="modelValue"
      :readonly="readonly"
      :placeholder="readonly ? undefined : '<h2>Titre de la section</h2>'"
      spellcheck="false"
      @input="
        emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)
      "
    />
    <p v-if="sourceMode && !readonly" class="bo-rich-hint">
      Les scripts et styles personnalisés sont retirés à l’enregistrement.
    </p>
    <EditorContent
      v-show="!sourceMode"
      class="bo-rich-document"
      :editor="editor"
    />
  </div>
</template>
