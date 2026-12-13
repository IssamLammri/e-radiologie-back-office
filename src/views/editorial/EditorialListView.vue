<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { Eye, FileSearch, Pencil, Plus, Search, Trash2 } from "lucide-vue-next";
import {
  editorialApi,
  errorMessage,
  resources,
  type Resource,
} from "../../api/editorialApi";
const route = useRoute();
const resource = computed(() => route.meta.resource as Resource);
const config = computed(() => resources[resource.value]);
const hasRelation = computed(
  () => !["specialties", "dems-exercises"].includes(resource.value),
);
const items = ref<any[]>([]),
  search = ref(""),
  loading = ref(false),
  error = ref("");
async function load() {
  loading.value = true;
  error.value = "";
  try {
    items.value = await editorialApi.list(resource.value);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}
const filtered = computed(() =>
  items.value.filter((item) =>
    (item.name || item.title || item.label || "")
      .toLocaleLowerCase("fr")
      .includes(search.value.trim().toLocaleLowerCase("fr")),
  ),
);
function title(item: any) {
  return item.name || item.title || item.label;
}
function relation(item: any) {
  return item.specialty?.name || item.modality?.name || item.exam?.name || "";
}
function detail(item: any) {
  switch (resource.value) {
    case "classifications":
      return item.type;
    case "specialties":
      return `${item.classificationCount} classification(s), ${item.courseCount} cours`;
    case "dems-exercises":
      return item.maskedName;
    case "report-templates":
      return item.category === "NORMAL" ? "Normal" : "Pathologique";
    default:
      return "";
  }
}
async function remove(item: any) {
  if (
    !window.confirm(`Supprimer « ${item.name || item.title || item.label} » ?`)
  )
    return;
  try {
    await editorialApi.remove(resource.value, item.id);
    await load();
  } catch (e) {
    error.value = errorMessage(e);
  }
}
onMounted(load);
watch(resource, () => {
  search.value = "";
  load();
});
</script>
<template>
  <div class="bo-editorial-page">
    <header class="bo-page-header">
      <h1 class="bo-page-title">{{ config.label }}</h1>
      <RouterLink class="bo-button" :to="`/content/${resource}/create`">
        <Plus :size="18" aria-hidden="true" /> Créer
      </RouterLink>
    </header>
    <p v-if="error" role="alert" class="bo-error">{{ error }}</p>

    <section
      class="bo-table-card"
      :aria-label="config.label"
      :aria-busy="loading"
    >
      <div class="bo-list-toolbar">
        <label class="bo-list-search">
          <Search :size="17" aria-hidden="true" />
          <span class="sr-only">Rechercher</span>
          <input
            v-model="search"
            class="bo-input"
            type="search"
            placeholder="Rechercher par nom"
          />
        </label>
        <span v-if="!loading" class="bo-list-count" role="status">
          {{ filtered.length }}
          {{ filtered.length === 1 ? "résultat" : "résultats" }}
        </span>
      </div>
      <p v-if="loading" role="status" class="bo-list-empty">Chargement…</p>
      <div v-else-if="!filtered.length" class="bo-list-empty">
        <FileSearch :size="27" aria-hidden="true" />
        <p>
          {{
            search
              ? "Aucun résultat pour cette recherche."
              : "Aucun contenu pour le moment."
          }}
        </p>
        <button
          v-if="search"
          type="button"
          class="bo-button secondary"
          @click="search = ''"
        >
          Effacer la recherche
        </button>
      </div>
      <div v-else class="bo-table-scroll">
        <table class="bo-table bo-list-table">
          <thead>
            <tr>
              <th scope="col">Nom</th>
              <th v-if="hasRelation" scope="col" class="bo-list-relation">
                Rattachement
              </th>
              <th
                v-if="resource === 'classifications'"
                scope="col"
                class="bo-list-format"
              >
                Format des règles
              </th>
              <th scope="col" class="bo-list-actions-head">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filtered" :key="item.id">
              <td>
                <RouterLink
                  class="bo-row-title"
                  :to="`/content/${resource}/${item.id}`"
                  >{{ title(item) }}</RouterLink
                >
                <small v-if="detail(item)" class="bo-row-meta">{{
                  detail(item)
                }}</small>
                <small
                  v-if="relation(item)"
                  class="bo-row-meta bo-row-mobile"
                  >{{ relation(item) }}</small
                >
              </td>
              <td v-if="hasRelation" class="bo-list-relation">
                {{ relation(item) || "—" }}
              </td>
              <td v-if="resource === 'classifications'" class="bo-list-format">
                <span
                  :class="[
                    'bo-format-label',
                    { 'is-html': item.rulesMode === 'HTML' },
                  ]"
                  >{{
                    item.rulesMode === "HTML"
                      ? "Page HTML"
                      : "Champs structurés"
                  }}</span
                >
              </td>
              <td>
                <div class="bo-list-actions">
                  <RouterLink
                    :to="`/content/${resource}/${item.id}`"
                    class="bo-tool"
                    aria-label="Consulter"
                    title="Consulter"
                    ><Eye :size="16" aria-hidden="true"
                  /></RouterLink>
                  <RouterLink
                    :to="`/content/${resource}/${item.id}/edit`"
                    class="bo-tool"
                    aria-label="Modifier"
                    title="Modifier"
                    ><Pencil :size="16" aria-hidden="true"
                  /></RouterLink>
                  <button
                    type="button"
                    class="bo-tool danger"
                    aria-label="Supprimer"
                    title="Supprimer"
                    @click="remove(item)"
                  >
                    <Trash2 :size="16" aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
