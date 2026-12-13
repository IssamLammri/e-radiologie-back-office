<script setup lang="ts">
import { CodeXml, Table2 } from "lucide-vue-next";
import type { EvaluationRuleForm } from "../../api/editorialApi";
import DragHandle from "./DragHandle.vue";
import RichTextEditor from "./RichTextEditor.vue";
import SortableList from "./SortableList.vue";

defineProps<{ readonly: boolean }>();
const mode = defineModel<"STRUCTURED" | "HTML">("mode", { required: true });
const html = defineModel<string>("html", { required: true });
const rules = defineModel<EvaluationRuleForm[]>("rules", { required: true });

function addRule() {
  rules.value = [
    ...rules.value,
    {
      grade: "",
      semiology: "",
      clinicalDescription: "",
      _key: crypto.randomUUID(),
    },
  ];
}
</script>

<template>
  <section id="evaluation" class="bo-panel bo-form-section">
    <div class="bo-section-title">
      <span class="bo-section-icon"
        ><Table2 :size="19" aria-hidden="true"
      /></span>
      <div>
        <h2>Règles d’évaluation sémiologiques</h2>
        <p v-if="!readonly">
          Choisissez le format qui s’affichera sur le site client.
        </p>
      </div>
    </div>

    <fieldset v-if="!readonly" class="bo-format-fieldset">
      <legend class="bo-label">Format des règles</legend>
      <div class="bo-format-options">
        <label
          class="bo-format-option"
          :class="{ 'is-selected': mode === 'STRUCTURED' }"
        >
          <input
            v-model="mode"
            type="radio"
            value="STRUCTURED"
            aria-labelledby="rules-structured-label"
            aria-describedby="rules-structured-hint"
          />
          <Table2 :size="18" aria-hidden="true" />
          <span
            ><strong id="rules-structured-label">Champs structurés</strong
            ><small id="rules-structured-hint"
              >Une ligne par grade ou score</small
            ></span
          >
        </label>
        <label
          class="bo-format-option"
          :class="{ 'is-selected': mode === 'HTML' }"
        >
          <input
            v-model="mode"
            type="radio"
            value="HTML"
            aria-labelledby="rules-html-label"
            aria-describedby="rules-html-hint"
          />
          <CodeXml :size="18" aria-hidden="true" />
          <span
            ><strong id="rules-html-label">Page HTML avec éditeur visuel</strong
            ><small id="rules-html-hint"
              >Texte mis en forme, tableaux et images</small
            ></span
          >
        </label>
      </div>
    </fieldset>

    <RichTextEditor
      v-if="mode === 'HTML'"
      v-model="html"
      label="Page des règles d’évaluation"
      :readonly="readonly"
    />
    <template v-else-if="readonly">
      <div v-if="rules.length" class="bo-table-scroll">
        <table class="bo-table">
          <thead>
            <tr>
              <th scope="col">Grade / score</th>
              <th scope="col">Sémiologie</th>
              <th scope="col">Description clinique</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(rule, index) in rules" :key="rule.id ?? index">
              <th class="bo-row-title" scope="row">{{ rule.grade }}</th>
              <td class="whitespace-pre-wrap">{{ rule.semiology }}</td>
              <td class="whitespace-pre-wrap">
                {{ rule.clinicalDescription }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="bo-inline-empty">
        Aucune règle d’évaluation renseignée.
      </p>
    </template>
    <template v-else>
      <p v-if="!rules.length" class="bo-inline-empty">
        Aucune règle pour le moment.
      </p>
      <p v-else class="bo-helper">
        Réordonnez les règles avec leur poignée ou les flèches.
      </p>
      <SortableList v-model="rules" label="Règles d’évaluation">
        <template #default="{ item: rule, index: i, handleId, move }">
          <div class="bo-block bo-rule">
            <div class="bo-rule-header">
              <DragHandle
                :handle-id="handleId"
                :label="`Déplacer la règle ${i + 1}`"
                @move="move"
              />
              <h3>Règle {{ i + 1 }}</h3>
              <div class="bo-rule-actions">
                <button
                  type="button"
                  class="bo-tool"
                  aria-label="Monter la règle"
                  :disabled="i === 0"
                  @click="move(-1)"
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="bo-tool"
                  aria-label="Descendre la règle"
                  :disabled="i === rules.length - 1"
                  @click="move(1)"
                >
                  ↓
                </button>
                <button
                  type="button"
                  class="bo-tool danger"
                  aria-label="Supprimer la règle"
                  @click="rules = rules.filter((_, index) => index !== i)"
                >
                  ×
                </button>
              </div>
            </div>
            <div class="bo-rule-fields">
              <label class="bo-label bo-rule-grade"
                >Grade / score<input
                  v-model="rule.grade"
                  class="bo-input"
                  required
                  maxlength="255"
              /></label>
              <label class="bo-label"
                >Sémiologie<textarea
                  v-model="rule.semiology"
                  class="bo-input"
                  rows="3"
                  required
                />
              </label>
              <label class="bo-label"
                >Description clinique<textarea
                  v-model="rule.clinicalDescription"
                  class="bo-input"
                  rows="3"
                  required
                />
              </label>
            </div>
          </div>
        </template>
      </SortableList>
      <button
        type="button"
        class="bo-button secondary justify-self-start"
        @click="addRule"
      >
        + Ajouter une règle
      </button>
    </template>
  </section>
</template>
