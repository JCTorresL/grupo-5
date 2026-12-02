<script setup lang="ts">
import { RouterLink, RouterView, useRoute } from 'vue-router';
import ReportGeneral from '../../components/reports/ReportGeneral.vue';

const route = useRoute();
const reportTabs = [
    { name: 'report-general', label: 'General' },
    { name: 'report-queries', label: 'Consultas' },
    { name: 'report-orders', label: 'Pedidos' },
];
</script>

<template>
    <section class="min-w-0 space-y-5" aria-labelledby="reports-title">
        <header>
            <h1 id="reports-title" class="workspace-title">Reportes</h1>
        </header>

        <nav
            aria-label="Secciones de reportes"
            class="grid w-full grid-cols-3 border-b border-line"
        >
            <RouterLink
                v-for="tab in reportTabs"
                :key="tab.name"
                :to="{ name: tab.name }"
                custom
                v-slot="{ href, navigate, isExactActive }"
            >
                <a
                    :href="href"
                    :aria-current="isExactActive || (tab.name === 'report-general' && route.name === 'reports') ? 'page' : undefined"
                    class="relative flex min-h-9.5 min-w-0 items-center justify-center rounded-t-md px-1 py-1 text-center text-sm font-medium text-ink-muted transition-colors hover:bg-workspace-focus/8 hover:text-workspace-focus focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-workspace-focus aria-[current=page]:bg-workspace-focus/8 aria-[current=page]:text-workspace-focus aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-px aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-workspace-focus aria-[current=page]:after:content-[''] motion-reduce:transition-none pointer-coarse:min-h-11 sm:px-4"
                    @click="navigate"
                >
                    {{ tab.label }}
                </a>
            </RouterLink>
        </nav>

        <RouterView v-slot="{ Component }">
            <component :is="Component || ReportGeneral" />
        </RouterView>
    </section>
</template>
