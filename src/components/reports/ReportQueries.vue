<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue';
import type { ConversationReportFilters } from '../../features/reports/reports.interface';
import { conversationsByIntent, topQueriedProducts, totalConversations, totalConversationsWithProductQuery } from '../../features/reports/useReports';
import { formatDisplayLabel } from '../UI/formatDisplay';
import QueryReportFilters from './UI/QueryReportFilters.vue';

const ReportChart = defineAsyncComponent(() => import('./ReportChart.vue'));

const filters = ref<ConversationReportFilters>({ startDate: '', endDate: '' });
const report = ref<{
    conversations: number;
    conversationsWithProductQuery: number;
    intents: Awaited<ReturnType<typeof conversationsByIntent>>;
    products: Awaited<ReturnType<typeof topQueriedProducts>>;
} | null>(null);
const loading = ref(false);
const error = ref('');
const intentLabels: Record<string, string> = {
    consulta_inventario: 'Consulta de inventario',
    pedido: 'Pedido',
    sin_intencion: 'Sin intención registrada',
};
const invalidRange = computed(() => {
    const { startDate, endDate } = filters.value;
    return Boolean(startDate && endDate && startDate > endDate);
});

watch(() => ({ ...filters.value }), async (selected, _, onCleanup) => {
    if (invalidRange.value) {
        loading.value = false;
        return;
    }

    let current = true;
    onCleanup(() => { current = false; });
    loading.value = true;
    error.value = '';

    try {
        const [conversations, conversationsWithProductQuery, intents, products] = await Promise.all([
            totalConversations(selected),
            totalConversationsWithProductQuery(selected),
            conversationsByIntent(selected),
            topQueriedProducts(selected),
        ]);
        if (current) report.value = { conversations, conversationsWithProductQuery, intents, products };
    } catch {
        if (current) error.value = 'No se pudo cargar el reporte de consultas.';
    } finally {
        if (current) loading.value = false;
    }
}, { immediate: true });
</script>

<template>
    <section class="min-w-0 space-y-4" aria-labelledby="query-report-title">
        <h2 id="query-report-title" class="text-xl font-semibold">Consultas</h2>
        <QueryReportFilters v-model="filters" />

        <p v-if="invalidRange" class="workspace-error" role="alert">La fecha inicial debe ser anterior o igual a la fecha final.</p>
        <p v-else-if="loading" class="workspace-notice" role="status">Cargando consultas…</p>
        <p v-else-if="error" class="workspace-error" role="alert">{{ error }}</p>
        <template v-else-if="report">
            <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="workspace-metric">
                    <dt>Conversaciones totales</dt>
                    <dd>{{ report.conversations }}</dd>
                </div>
                <div class="workspace-metric" data-tone="violet">
                    <dt>Conversaciones con consulta de producto registrada</dt>
                    <dd>{{ report.conversationsWithProductQuery }}</dd>
                </div>
            </dl>
            <div class="grid gap-4 xl:grid-cols-2">
                <ReportChart
                    title="Conversaciones por intención registrada"
                    :labels="report.intents.map(({ intent }) => intentLabels[intent] ?? formatDisplayLabel(intent))"
                    :series="[{ name: 'Conversaciones', values: report.intents.map(({ conversations }) => conversations) }]"
                    empty-message="No hay conversaciones para los filtros seleccionados."
                    horizontal
                />
                <ReportChart
                    title="Productos más consultados"
                    :labels="report.products.map(({ product }) => product)"
                    :series="[{ name: 'Conversaciones', values: report.products.map(({ conversations }) => conversations) }]"
                    empty-message="No hay consultas de producto registradas para los filtros seleccionados."
                    horizontal
                />
            </div>
        </template>
    </section>
</template>
