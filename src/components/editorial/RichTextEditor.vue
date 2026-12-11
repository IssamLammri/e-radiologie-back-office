<script setup lang="ts">
import { shallowRef, watch } from "vue";
import { useEditor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
const props = defineProps<{
  modelValue: string;
  label: string;
  readonly?: boolean;
}>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const sourceMode = shallowRef(false);
const editor = useEditor({
  extensions: [StarterKit, Image.configure({ inline: true }), TableKit],
  content: props.modelValue || "",
  editable: !props.readonly,
  editorProps: {
    attributes: {
      role: "textbox",
      "aria-label": props.label,
      "aria-multiline": "true",
      class: "rich-content",
    },
  },
  onUpdate: ({ editor }) => emit("update:modelValue", editor.getHTML()),
});
watch(
  () => props.modelValue,
  (value) => {
    if (!sourceMode.value && editor.value && editor.value.getHTML() !== value)
      editor.value.commands.setContent(value || "", { emitUpdate: false });
  },
);
watch(
  () => props.readonly,
  (value) => editor.value?.setEditable(!value),
);
watch(
  () => props.label,
  (label) =>
    editor.value?.setOptions({
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-label": label,
          "aria-multiline": "true",
          class: "rich-content",
        },
      },
    }),
);
const tools = [
  {
    name: "Gras",
    action: () => editor.value?.chain().focus().toggleBold().run(),
  },
  {
    name: "Italique",
    action: () => editor.value?.chain().focus().toggleItalic().run(),
  },
  {
    name: "Titre",
    action: () =>
      editor.value?.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    name: "Sous-titre",
    action: () =>
      editor.value?.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  { name: "Citation", action: () => editor.value?.chain().focus().toggleBlockquote().run() },
  { name: "Barré", action: () => editor.value?.chain().focus().toggleStrike().run() },
  { name: "Souligné", action: () => editor.value?.chain().focus().toggleUnderline().run() },
  { name: "Séparateur", action: () => editor.value?.chain().focus().setHorizontalRule().run() },
  { name: "Lien", action: () => {
    const url = window.prompt("Adresse du lien (https:// ou mailto:)");
    if (url && /^(https?:\/\/|mailto:)/i.test(url)) editor.value?.chain().focus().setLink({ href: url }).run();
  } },
  { name: "Image URL", action: () => {
    const url = window.prompt("Adresse de l’image (https://)");
    if (url && /^https?:\/\//i.test(url)) editor.value?.chain().focus().setImage({ src: url }).run();
  } },
  { name: "Tableau", action: () => editor.value?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { name: "+ Ligne", action: () => editor.value?.chain().focus().addRowAfter().run() },
  { name: "+ Colonne", action: () => editor.value?.chain().focus().addColumnAfter().run() },
  { name: "Supprimer tableau", action: () => editor.value?.chain().focus().deleteTable().run() },
  {
    name: "Liste",
    action: () => editor.value?.chain().focus().toggleBulletList().run(),
  },
  {
    name: "Numérotation",
    action: () => editor.value?.chain().focus().toggleOrderedList().run(),
  },
  { name: "Annuler", action: () => editor.value?.chain().focus().undo().run() },
  {
    name: "Rétablir",
    action: () => editor.value?.chain().focus().redo().run(),
  },
];
function toggleSource() {
  if (sourceMode.value) {
    editor.value?.commands.setContent(props.modelValue || "", { emitUpdate: false });
  }
  sourceMode.value = !sourceMode.value;
}
</script>
<template>
  <div class="bo-rich-editor">
    <div
      v-if="!readonly"
      role="toolbar"
      :aria-label="`Mise en forme : ${label}`"
      class="bo-rich-toolbar"
    >
      <button
        v-for="tool in tools"
        :key="tool.name"
        type="button"
        @click="tool.action"
      >
        {{ tool.name }}
      </button>
      <button type="button" :aria-pressed="sourceMode" @click="toggleSource">{{ sourceMode ? "Éditeur visuel" : "Code HTML" }}</button>
    </div>
    <button v-if="readonly" type="button" class="bo-tool m-2" :aria-pressed="sourceMode" @click="toggleSource">{{ sourceMode ? "Aperçu visuel" : "Voir le code HTML" }}</button>
    <textarea v-if="sourceMode" class="bo-rich-source" :aria-label="`Code HTML : ${label}`"
      :value="modelValue" :readonly="readonly" spellcheck="false"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)" />
    <p v-if="sourceMode && !readonly" class="p-2 text-xs text-slate-500">Le mode visuel prend en charge les éléments courants. Gardez le mode HTML pour conserver les balises ou styles avancés lors de l’édition.</p>
    <EditorContent v-show="!sourceMode" :editor="editor" />
  </div>
</template>
