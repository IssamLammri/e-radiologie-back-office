<script setup lang="ts">
import { inject, onBeforeUnmount, shallowRef, useId } from "vue";
import { editorialApi, errorMessage } from "../../api/editorialApi";
import { pendingUploadsKey } from "./uploadState";
import MediaField from "./MediaField.vue";

const props = defineProps<{ modelValue: string[]; readonly?: boolean }>();
const emit = defineEmits<{ "update:modelValue": [value: string[]] }>();
const input = shallowRef<HTMLInputElement>();
const uploading = shallowRef(false);
const error = shallowRef("");
const id = useId();
const pendingUploads = inject(pendingUploadsKey, undefined);
const controller = new AbortController();
onBeforeUnmount(() => controller.abort());

function update(index: number, path: string) {
  const next = [...props.modelValue];
  next[index] = path;
  emit("update:modelValue", next);
}
function remove(index: number) {
  emit("update:modelValue", props.modelValue.filter((_, i) => i !== index));
}
function move(index: number, delta: number) {
  const next = [...props.modelValue];
  [next[index], next[index + delta]] = [next[index + delta], next[index]];
  emit("update:modelValue", next);
}
async function upload(event: Event) {
  const target = event.target as HTMLInputElement;
  const files = Array.from(target.files ?? []);
  target.value = "";
  if (!files.length || uploading.value || props.readonly) return;
  error.value = "";
  if (props.modelValue.length + files.length > 30) {
    error.value = "Un planchage peut contenir 30 images maximum.";
    return;
  }
  if (files.some((file) => !["image/png", "image/jpeg", "image/webp"].includes(file.type) || !file.size || file.size > 5_000_000)) {
    error.value = "Choisir des images PNG, JPEG ou WebP de 5 Mo maximum chacune.";
    return;
  }
  uploading.value = true;
  if (pendingUploads) pendingUploads.value++;
  const paths = [...props.modelValue];
  try {
    for (const file of files) {
      paths.push(await editorialApi.upload(file, controller.signal));
      emit("update:modelValue", [...paths]);
    }
  } catch (cause) {
    if (!controller.signal.aborted) error.value = errorMessage(cause);
  } finally {
    if (pendingUploads) pendingUploads.value--;
    uploading.value = false;
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <label class="bo-label" :for="`${id}-files`">Images du dossier ({{ modelValue.length }})</label>
      <div v-if="!readonly" class="flex flex-wrap gap-2">
        <input :id="`${id}-files`" ref="input" class="sr-only" type="file" multiple
          accept="image/png,image/jpeg,image/webp" :disabled="uploading" @change="upload" />
        <button type="button" class="bo-button secondary" :disabled="uploading || modelValue.length >= 30"
          @click="input?.click()">{{ uploading ? "Import en cours…" : "+ Importer plusieurs images" }}</button>
        <button type="button" class="bo-button secondary" :disabled="uploading || modelValue.length >= 30"
          @click="emit('update:modelValue', [...modelValue, ''])">+ Ajouter une URL</button>
      </div>
    </div>
    <p class="text-xs text-slate-500">PNG, JPEG ou WebP · 5 Mo par image · 30 images maximum. La première image sert de couverture.</p>
    <p v-if="error" role="alert" class="bo-error">{{ error }}</p>
    <div v-for="(path, index) in modelValue" :key="index" class="bo-block space-y-3">
      <div class="flex items-center justify-between gap-2">
        <strong class="text-sm">Image {{ index + 1 }}{{ index === 0 ? " · Couverture" : "" }}</strong>
        <div v-if="!readonly" class="flex gap-2">
          <button type="button" class="bo-tool" :disabled="uploading || index === 0" :aria-label="`Monter l’image ${index + 1}`" @click="move(index, -1)">↑</button>
          <button type="button" class="bo-tool" :disabled="uploading || index === modelValue.length - 1" :aria-label="`Descendre l’image ${index + 1}`" @click="move(index, 1)">↓</button>
          <button type="button" class="bo-tool text-red-600" :disabled="uploading" :aria-label="`Supprimer l’image ${index + 1}`" @click="remove(index)">Supprimer</button>
        </div>
      </div>
      <MediaField :model-value="path" :label="`Image ${index + 1}`" :readonly="readonly || uploading"
        @update:model-value="update(index, $event)" />
    </div>
    <p v-if="!modelValue.length" class="text-sm text-slate-500">Ajoutez au moins une image pour ce planchage.</p>
  </div>
</template>
