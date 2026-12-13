<script setup lang="ts">
import { computed, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  BookOpen,
  ChevronRight,
  ClipboardList,
  FileText,
  Folders,
  LayoutDashboard,
  ListTree,
  Menu,
  PanelsTopLeft,
  ScanLine,
  Stethoscope,
  Tags,
  UserRound,
  Users,
} from "lucide-vue-next";
import { useAuthStore } from "../../stores/auth";
import { resources } from "../../api/editorialApi";
import WorkspaceNavigation from "./WorkspaceNavigation.vue";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const mobileMenu = useTemplateRef<HTMLDialogElement>("mobileMenu");

const home = {
  label: "Tableau de bord",
  to: "/dashboard",
  icon: LayoutDashboard,
};
const profile = { label: "Mon profil", to: "/profile", icon: UserRound };
const adminGroups = [
  {
    label: "Enseignement",
    items: [
      {
        label: resources.classifications.label,
        to: "/content/classifications",
        icon: ListTree,
      },
      {
        label: resources.courses.label,
        to: "/content/courses",
        icon: BookOpen,
      },
      {
        label: resources["dems-exercises"].label,
        to: "/content/dems-exercises",
        icon: PanelsTopLeft,
      },
      { label: "Cas cliniques", to: "/cases", icon: ScanLine },
    ],
  },
  {
    label: "Comptes rendus",
    items: [
      {
        label: resources["report-templates"].label,
        to: "/content/report-templates",
        icon: FileText,
      },
      {
        label: resources["report-exams"].label,
        to: "/content/report-exams",
        icon: ClipboardList,
      },
    ],
  },
  {
    label: "Référentiels",
    items: [
      {
        label: resources.specialties.label,
        to: "/content/specialties",
        icon: Stethoscope,
      },
      { label: "Modalités", to: "/modalities", icon: Folders },
      { label: "Catégories", to: "/categories", icon: Tags },
    ],
  },
  {
    label: "Accès",
    items: [{ label: "Utilisateurs", to: "/users", icon: Users }],
  },
];

const groups = computed(() =>
  auth.isAdmin ? [{ items: [home] }, ...adminGroups] : [{ items: [home] }],
);
const activeItem = computed(
  () =>
    groups.value
      .flatMap((group) => group.items)
      .concat(profile)
      .find(({ to }) => route.path === to || route.path.startsWith(to + "/")) ??
    home,
);
const pageAction = computed(() => {
  if (route.path === activeItem.value.to) return "";
  if (route.path.endsWith("/create")) return "Création";
  if (route.path.endsWith("/edit")) return "Modification";
  return "Consultation";
});
const initials = computed(() =>
  [auth.user?.firstName, auth.user?.lastName]
    .map((name) => name?.trim().charAt(0))
    .join("")
    .toUpperCase(),
);

function closeMenu() {
  mobileMenu.value?.close();
}

function logout() {
  closeMenu();
  auth.logout();
  void router.push("/login");
}

watch(() => route.path, closeMenu);
</script>

<template>
  <div class="workspace">
    <a class="workspace-skip" href="#workspace-main">Aller au contenu</a>
    <aside class="workspace-sidebar">
      <WorkspaceNavigation
        :groups="groups"
        :active-path="activeItem.to"
        @logout="logout"
      />
    </aside>

    <dialog
      id="workspace-menu"
      ref="mobileMenu"
      class="workspace-drawer"
      aria-label="Menu de navigation"
      @click.self="closeMenu"
    >
      <WorkspaceNavigation
        :groups="groups"
        :active-path="activeItem.to"
        mobile
        @close="closeMenu"
        @navigate="closeMenu"
        @logout="logout"
      />
    </dialog>

    <div class="workspace-body">
      <header class="workspace-topbar">
        <button
          type="button"
          class="workspace-menu-button"
          aria-label="Ouvrir le menu"
          aria-controls="workspace-menu"
          aria-haspopup="dialog"
          @click="mobileMenu?.showModal()"
        >
          <Menu :size="22" aria-hidden="true" />
        </button>
        <nav class="workspace-crumb" aria-label="Fil d’Ariane">
          <RouterLink v-if="pageAction" :to="activeItem.to">{{
            activeItem.label
          }}</RouterLink>
          <span v-else aria-current="page">{{ activeItem.label }}</span>
          <ChevronRight v-if="pageAction" :size="14" aria-hidden="true" />
          <span v-if="pageAction" aria-current="page">{{ pageAction }}</span>
        </nav>
        <RouterLink
          to="/profile"
          class="workspace-account"
          aria-label="Mon profil"
        >
          <span class="workspace-avatar" aria-hidden="true">{{
            initials || "ER"
          }}</span>
          <span v-if="auth.fullName" class="workspace-account-name">{{
            auth.fullName
          }}</span>
        </RouterLink>
      </header>

      <main id="workspace-main" class="workspace-main" tabindex="-1">
        <RouterView :key="route.path" />
      </main>

      <footer class="workspace-footer">
        <span>e-Radiologie</span>
        <a
          href="https://www.linkedin.com/in/issam-lammri-2a3174163/"
          target="_blank"
          rel="noopener noreferrer"
          >Issam LAMMRI</a
        >
      </footer>
    </div>
  </div>
</template>
