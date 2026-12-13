<script setup lang="ts">
import {
  ArrowRight,
  BookOpen,
  FileText,
  ListTree,
  PanelsTopLeft,
  ScanLine,
} from "lucide-vue-next";
import { useAuthStore } from "../stores/auth";

const auth = useAuthStore();
const sections = [
  {
    title: "Classifications",
    text: "Règles d’évaluation et tableaux de référence",
    to: "/content/classifications",
    icon: ListTree,
  },
  {
    title: "Cours théoriques",
    text: "Chapitres, supports et illustrations",
    to: "/content/courses",
    icon: BookOpen,
  },
  {
    title: "Planchages DEMS",
    text: "Dossiers d’imagerie et réponses de référence",
    to: "/content/dems-exercises",
    icon: PanelsTopLeft,
  },
  {
    title: "Cas cliniques",
    text: "Dossiers, observations et corrections",
    to: "/cases",
    icon: ScanLine,
  },
  {
    title: "Modèles de comptes rendus",
    text: "Modèles par examen d’imagerie",
    to: "/content/report-templates",
    icon: FileText,
  },
];
</script>

<template>
  <div class="bo-dashboard">
    <header class="bo-dashboard-header">
      <h1 class="bo-page-title">
        {{ auth.isAdmin ? "Tableau de bord" : "Votre espace e-Radiologie" }}
      </h1>
      <p class="bo-page-subtitle">
        {{
          auth.isAdmin
            ? "Gérez les contenus pédagogiques du site client."
            : auth.fullName
        }}
      </p>
    </header>
    <section
      v-if="auth.isAdmin"
      class="bo-panel bo-dashboard-links"
      aria-label="Contenus pédagogiques"
    >
      <RouterLink
        v-for="section in sections"
        :key="section.to"
        :to="section.to"
        class="bo-dashboard-link"
      >
        <span class="bo-section-icon"
          ><component :is="section.icon" :size="20" aria-hidden="true"
        /></span>
        <span
          ><strong>{{ section.title }}</strong
          ><small>{{ section.text }}</small></span
        >
        <ArrowRight :size="18" aria-hidden="true" />
      </RouterLink>
    </section>
  </div>
</template>
