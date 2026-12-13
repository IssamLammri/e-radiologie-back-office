<script setup lang="ts">
import { Crosshair, LogOut, X, type LucideIcon } from "lucide-vue-next";

defineProps<{
  groups: {
    label?: string;
    items: { label: string; to: string; icon: LucideIcon }[];
  }[];
  activePath: string;
  mobile?: boolean;
}>();

const emit = defineEmits<{ navigate: []; close: []; logout: [] }>();
</script>

<template>
  <div class="workspace-rail">
    <div class="workspace-brand-row">
      <RouterLink
        to="/dashboard"
        class="workspace-brand"
        @click="emit('navigate')"
      >
        <span class="workspace-brand-mark"
          ><Crosshair :size="21" aria-hidden="true"
        /></span>
        <span>e-Radiologie<small>Administration</small></span>
      </RouterLink>
      <button
        v-if="mobile"
        type="button"
        class="workspace-rail-close"
        aria-label="Fermer le menu"
        @click="emit('close')"
      >
        <X :size="22" aria-hidden="true" />
      </button>
    </div>

    <nav class="workspace-nav" aria-label="Navigation principale">
      <div
        v-for="group in groups"
        :key="group.label ?? 'overview'"
        class="workspace-nav-group"
      >
        <p v-if="group.label" class="workspace-nav-label">{{ group.label }}</p>
        <RouterLink
          v-for="item in group.items"
          :key="item.to"
          :to="item.to"
          class="workspace-nav-link"
          :class="{ 'is-current': item.to === activePath }"
          :aria-current="item.to === activePath ? 'page' : undefined"
          @click="emit('navigate')"
        >
          <component
            :is="item.icon"
            :size="17"
            :stroke-width="1.75"
            aria-hidden="true"
          />
          <span>{{ item.label }}</span>
        </RouterLink>
      </div>
    </nav>

    <div class="workspace-rail-footer">
      <button type="button" class="workspace-nav-link" @click="emit('logout')">
        <LogOut :size="17" :stroke-width="1.75" aria-hidden="true" />
        <span>Déconnexion</span>
      </button>
    </div>
  </div>
</template>
