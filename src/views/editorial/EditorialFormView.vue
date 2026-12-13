<script setup lang="ts">
import { computed, onMounted, provide, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  editorialApi,
  errorMessage,
  resources,
  answerFields,
  type Resource,
  type CourseSectionForm,
  type EvaluationRuleForm,
} from "../../api/editorialApi";
import { modalitiesApi } from "../../api/modalitiesApi";
import RichTextEditor from "../../components/editorial/RichTextEditor.vue";
import MediaField from "../../components/editorial/MediaField.vue";
import DemsImagesField from "../../components/editorial/DemsImagesField.vue";
import CourseSectionEditor from "../../components/editorial/CourseSectionEditor.vue";
import SortableList from "../../components/editorial/SortableList.vue";
import ClassificationRulesEditor from "../../components/editorial/ClassificationRulesEditor.vue";
import {
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  Pencil,
  Save,
} from "lucide-vue-next";
import { pendingUploadsKey } from "../../components/editorial/uploadState";
const pendingUploads = ref(0);
provide(pendingUploadsKey, pendingUploads);
const route = useRoute(),
  router = useRouter();
const resource = route.meta.resource as Resource;
const config = resources[resource];
const id = route.params.id ? Number(route.params.id) : null;
const readonly = computed(() => route.meta.readOnly === true);
const form = ref<{
  rules: EvaluationRuleForm[];
  rulesMode: "STRUCTURED" | "HTML";
  rulesHtml: string;
  sections: CourseSectionForm[];
  [key: string]: any;
}>({
  name: "",
  position: 0,
  type: "",
  description: "",
  indications: "",
  specialtyId: null,
  rules: [],
  rulesMode: "STRUCTURED",
  rulesHtml: "",
  title: "",
  imagePath: "",
  imagePaths: [],
  authorName: "",
  institution: "",
  sections: [],
  maskedName: "",
  clinicalPresentation: "",
  identification: "",
  analyticStudy: "",
  syntheticStudy: "",
  differentialDiagnosis: "",
  management: "",
  modalityId: null,
  examId: null,
  category: "NORMAL",
  label: "",
  contentHtml: "",
  conclusionHtml: "",
});
const specialties = ref<any[]>([]),
  modalities = ref<any[]>([]),
  exams = ref<any[]>([]);
const loading = ref(true),
  saving = ref(false),
  loadError = ref(""),
  recordTitle = ref(""),
  error = ref("");
const isSpecialtyLinked =
  resource === "classifications" || resource === "courses";
const newKey = () => crypto.randomUUID();
const specialtyName = computed(
  () =>
    specialties.value.find(
      (specialty) => specialty.id === form.value.specialtyId,
    )?.name,
);
const pageTitle = computed(
  () =>
    recordTitle.value || (id ? config.singular : `Créer · ${config.singular}`),
);
const formHeading = computed(() => {
  if (resource === "dems-exercises") return "Dossier du planchage";
  if (resource === "courses") return "Présentation du cours";
  if (resource === "report-templates") return "Modèle de compte rendu";
  return "Informations générales";
});
onMounted(async () => {
  try {
    if (isSpecialtyLinked)
      specialties.value = await editorialApi.list("specialties");
    if (resource === "report-exams")
      modalities.value = await modalitiesApi.getAdminAll();
    if (resource === "report-templates")
      exams.value = await editorialApi.list("report-exams");
    if (id) {
      const result = await editorialApi.get(resource, id);
      form.value = { ...form.value, ...result, ...result.answers };
      recordTitle.value = result.name || result.title || result.label || "";
      if (
        resource === "dems-exercises" &&
        !form.value.imagePaths.length &&
        result.imagePath
      ) {
        form.value.imagePaths = [result.imagePath];
      }
    }
  } catch (e) {
    loadError.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
});
function payload() {
  const keys: Record<Resource, string[]> = {
    specialties: ["name", "position"],
    classifications: [
      "name",
      "type",
      "description",
      "indications",
      "specialtyId",
      "rulesMode",
      form.value.rulesMode === "HTML" ? "rulesHtml" : "rules",
    ],
    courses: [
      "title",
      "imagePath",
      "authorName",
      "institution",
      "specialtyId",
      "sections",
    ],
    "dems-exercises": [
      "name",
      "maskedName",
      "imagePaths",
      "clinicalPresentation",
      ...answerFields.map(([key]) => key),
    ],
    "report-exams": ["name", "modalityId"],
    "report-templates": [
      "examId",
      "category",
      "label",
      "contentHtml",
      "conclusionHtml",
    ],
  };
  const data = Object.fromEntries(
    keys[resource].map((key) => [key, form.value[key]]),
  );
  if (resource === "dems-exercises") {
    data.imagePaths = form.value.imagePaths
      .map((path: string) => path.trim())
      .filter(Boolean);
  }
  return data;
}
async function submit() {
  if (readonly.value || saving.value || pendingUploads.value > 0) return;
  saving.value = true;
  error.value = "";
  try {
    if (id) await editorialApi.update(resource, id, payload());
    else await editorialApi.create(resource, payload());
    router.push(`/content/${resource}`);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <div class="bo-editorial-page">
    <header class="bo-page-header">
      <div>
        <RouterLink :to="`/content/${resource}`" class="bo-back-link">
          <ArrowLeft :size="16" aria-hidden="true" /> Retour à la liste
        </RouterLink>
        <h1 class="bo-page-title">{{ pageTitle }}</h1>
      </div>
      <RouterLink
        v-if="readonly && !loading && !loadError"
        class="bo-button"
        :to="`/content/${resource}/${id}/edit`"
      >
        <Pencil :size="16" aria-hidden="true" /> Modifier
      </RouterLink>
    </header>

    <p v-if="loading" role="status" class="bo-panel bo-helper">Chargement…</p>
    <p v-if="loadError" role="alert" class="bo-error whitespace-pre-wrap">
      {{ loadError }}
    </p>

    <div
      v-if="!loading && !loadError"
      :class="{ 'bo-editorial-grid': resource === 'classifications' }"
    >
      <form class="bo-editorial-form" @submit.prevent="submit">
        <section id="informations" class="bo-panel bo-form-section">
          <div class="bo-section-title">
            <span class="bo-section-icon"
              ><ClipboardList :size="19" aria-hidden="true"
            /></span>
            <h2>{{ formHeading }}</h2>
          </div>
          <dl
            v-if="readonly && resource === 'classifications'"
            class="bo-record-details"
          >
            <div>
              <dt>Spécialité</dt>
              <dd>{{ specialtyName || "—" }}</dd>
            </div>
            <div>
              <dt>Type de classification</dt>
              <dd>
                <span class="bo-type">{{ form.type || "—" }}</span>
              </dd>
            </div>
            <div class="bo-record-prose">
              <dt>Description</dt>
              <dd>{{ form.description || "—" }}</dd>
            </div>
            <div class="bo-record-prose">
              <dt>Indications générales</dt>
              <dd>{{ form.indications || "—" }}</dd>
            </div>
          </dl>
          <div
            v-else
            class="bo-form-fields"
            :class="{
              'bo-classification-fields': resource === 'classifications',
            }"
          >
            <label
              v-if="resource !== 'courses' && resource !== 'report-templates'"
              class="bo-label block"
              >Nom<input
                v-model="form.name"
                class="bo-input mt-2"
                required
                maxlength="255"
                :disabled="readonly" /></label
            ><label v-if="resource === 'specialties'" class="bo-label block"
              >Ordre d’affichage<input
                v-model.number="form.position"
                type="number"
                min="0"
                class="bo-input mt-2"
                required
                :disabled="readonly" /></label
            ><label v-if="isSpecialtyLinked" class="bo-label block"
              >Spécialité<select
                aria-label="Spécialité"
                v-model="form.specialtyId"
                class="bo-input mt-2"
                required
                :disabled="readonly"
              >
                <option :value="null" disabled>Choisir une spécialité</option>
                <option v-for="s in specialties" :value="s.id" :key="s.id">
                  {{ s.name }}
                </option>
              </select>
              <p v-if="!specialties.length" class="mt-2 text-amber-700 text-sm">
                Créez d’abord une spécialité.
              </p></label
            >
            <template v-if="resource === 'classifications'"
              ><label class="bo-label block"
                >Type de classification (tag)<input
                  v-model="form.type"
                  class="bo-input mt-2"
                  required
                  maxlength="120"
                  :disabled="readonly" /></label
              ><label class="bo-label block bo-form-wide"
                >Description<textarea
                  v-model="form.description"
                  class="bo-input mt-2 min-h-24"
                  required
                  :disabled="readonly"
                /></label
              ><label class="bo-label block bo-form-wide"
                >Indications générales<textarea
                  v-model="form.indications"
                  class="bo-input mt-2 min-h-24"
                  required
                  :disabled="readonly"
                /></label
            ></template>
            <template v-if="resource === 'courses'"
              ><label class="bo-label block"
                >Nom du cours<input
                  v-model="form.title"
                  class="bo-input mt-2"
                  required
                  maxlength="255"
                  :disabled="readonly" /></label
              ><MediaField
                v-model="form.imagePath"
                label="Image de présentation"
                :readonly="readonly" />
              <div class="grid md:grid-cols-2 gap-5">
                <label class="bo-label block"
                  >Rédacteur / créateur<input
                    v-model="form.authorName"
                    class="bo-input mt-2"
                    required
                    maxlength="255"
                    :disabled="readonly" /></label
                ><label class="bo-label block"
                  >Hôpital / établissement / lieu d’exercice<input
                    v-model="form.institution"
                    class="bo-input mt-2"
                    required
                    maxlength="255"
                    :disabled="readonly"
                /></label></div
            ></template>
            <template v-if="resource === 'dems-exercises'"
              ><label class="bo-label block"
                >Nom de masquage (titre alternatif)<input
                  v-model="form.maskedName"
                  class="bo-input mt-2"
                  required
                  maxlength="255"
                  :disabled="readonly" /></label
              ><DemsImagesField
                v-model="form.imagePaths"
                :readonly="readonly" /><label class="bo-label block"
                >Présentation clinique d’admission (énoncé)<textarea
                  v-model="form.clinicalPresentation"
                  class="bo-input mt-2 min-h-32"
                  required
                  :disabled="readonly"
                /></label
              ><label
                v-for="[key, label] in answerFields"
                :key="key"
                class="bo-label block"
                >{{ label }} · Réponse de référence<textarea
                  v-model="form[key]"
                  class="bo-input mt-2 min-h-32"
                  required
                  :disabled="readonly"
                /></label
            ></template>
            <label v-if="resource === 'report-exams'" class="bo-label block"
              >Modalité<select
                aria-label="Modalité"
                v-model="form.modalityId"
                class="bo-input mt-2"
                required
                :disabled="readonly"
              >
                <option :value="null" disabled>Choisir une modalité</option>
                <option v-for="m in modalities" :key="m.id" :value="m.id">
                  {{ m.name }}
                </option>
              </select></label
            >
            <template v-if="resource === 'report-templates'"
              ><label class="bo-label block"
                >Examen<select
                  aria-label="Examen"
                  v-model="form.examId"
                  class="bo-input mt-2"
                  required
                  :disabled="readonly"
                >
                  <option :value="null" disabled>Choisir un examen</option>
                  <option v-for="exam in exams" :key="exam.id" :value="exam.id">
                    {{ exam.name }} · {{ exam.modality.name }}
                  </option>
                </select></label
              >
              <div class="grid md:grid-cols-2 gap-5">
                <label class="bo-label block"
                  >Catégorie<select
                    aria-label="Catégorie"
                    v-model="form.category"
                    class="bo-input mt-2"
                    :disabled="readonly"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="PATHOLOGICAL">Pathologique</option>
                  </select></label
                ><label class="bo-label block"
                  >Libellé du résultat / diagnostic<input
                    v-model="form.label"
                    class="bo-input mt-2"
                    required
                    maxlength="255"
                    :disabled="readonly"
                /></label>
              </div>
              <div>
                <label class="bo-label block mb-2">Contenu du modèle</label
                ><RichTextEditor
                  v-model="form.contentHtml"
                  label="Contenu du modèle"
                  :readonly="readonly"
                />
              </div>
              <div>
                <label class="bo-label block mb-2"
                  >Conclusion diagnostique</label
                ><RichTextEditor
                  v-model="form.conclusionHtml"
                  label="Conclusion du modèle"
                  :readonly="readonly"
                />
              </div>
              <p class="text-xs text-slate-500">
                Cette interface gère les modèles éditoriaux. Les comptes rendus
                privés des médecins n’y sont pas accessibles.
              </p></template
            >
          </div>
        </section>
        <ClassificationRulesEditor
          v-if="resource === 'classifications'"
          v-model:mode="form.rulesMode"
          v-model:html="form.rulesHtml"
          v-model:rules="form.rules"
          :readonly="readonly"
        />
        <section v-if="resource === 'courses'" class="bo-panel space-y-5">
          <h2 class="text-lg font-bold">Arborescence du cours</h2>
          <p class="text-sm text-slate-500">
            Ajoutez les titres, sous-titres et blocs. Glissez leurs poignées
            pour réordonner les éléments d’un même niveau. Les flèches restent
            disponibles.
          </p>
          <SortableList
            v-model="form.sections"
            label="Sections du cours"
            :readonly="readonly"
          >
            <template #default="{ item: section, index: i, handleId, move }">
              <CourseSectionEditor
                :section="section"
                :readonly="readonly"
                :handle-id="handleId"
                :index="i"
                :sibling-count="form.sections.length"
                @remove="form.sections.splice(i, 1)"
                @up="move(-1)"
                @down="move(1)"
              />
            </template>
          </SortableList>
          <button
            v-if="!readonly"
            type="button"
            class="bo-button secondary"
            @click="
              form.sections.push({
                title: '',
                blocks: [],
                children: [],
                _key: newKey(),
              })
            "
          >
            + Ajouter une section
          </button>
        </section>
        <p v-if="error" role="alert" class="bo-error whitespace-pre-wrap">
          {{ error }}
        </p>
        <div v-if="!readonly" class="bo-form-actions">
          <RouterLink class="bo-button secondary" :to="`/content/${resource}`"
            >Annuler</RouterLink
          ><button
            class="bo-button"
            type="submit"
            :disabled="saving || pendingUploads > 0"
          >
            <Save :size="16" aria-hidden="true" />
            {{
              pendingUploads > 0
                ? "Import d’image en cours…"
                : saving
                  ? "Enregistrement…"
                  : "Enregistrer"
            }}
          </button>
        </div>
      </form>

      <aside v-if="resource === 'classifications'" class="bo-form-aside">
        <nav class="bo-form-index" aria-label="Sur cette fiche">
          <h2>Sur cette fiche</h2>
          <a href="#informations"
            >Informations générales <ChevronRight :size="15" aria-hidden="true"
          /></a>
          <a href="#evaluation"
            >Règles d’évaluation <ChevronRight :size="15" aria-hidden="true"
          /></a>
        </nav>
      </aside>
    </div>
  </div>
</template>
