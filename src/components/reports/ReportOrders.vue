<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import type { DispatchBranch } from '../../features/orders/orders.interface';
import { getOrders } from '../../features/orders/useOrders';
import type { OrderReportFilters as OrderFilters, OrdersByDate } from '../../features/reports/reports.interface';
import {
    ordersByDateAndFulfillmentMethod,
    topOrderedProducts,
    totalCollectedRevenue,
    totalOrders,
    totalPaidOrders,
} from '../../features/reports/useReports';
import { formatDisplayDate } from '../UI/formatDisplay';
import OrderReportFilters from './UI/OrderReportFilters.vue';

const ReportChart = defineAsyncComponent(() => import('./ReportChart.vue'));

const filters = ref<OrderFilters>({ startDate: '', endDate: '', branchId: '' });
const branches = ref<Pick<DispatchBranch, 'id' | 'name'>[]>([]);
const report = ref<{
    orders: number;
    paidOrders: number;
    collectedRevenue: number;
    dailyOrders: OrdersByDate[];
    products: Awaited<ReturnType<typeof topOrderedProducts>>;
} | null>(null);
const currency = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });
const loading = ref(false);
const error = ref('');
const branchError = ref(false);
const invalidRange = computed(() => {
    const { startDate, endDate } = filters.value;
    return Boolean(startDate && endDate && startDate > endDate);
});

onMounted(async () => {
    try {
        const orders = await getOrders();
        const branchesById = new Map<string, Pick<DispatchBranch, 'id' | 'name'>>();
        for (const { dispatchBranch } of orders) {
            if (dispatchBranch?.id && dispatchBranch.name) {
                branchesById.set(dispatchBranch.id, { id: dispatchBranch.id, name: dispatchBranch.name });
            }
        }
        branches.value = [...branchesById.values()].sort((first, second) => first.name.localeCompare(second.name, 'es-CO'));
    } catch {
        branchError.value = true;
    }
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
        const [orders, paidOrders, collectedRevenue, dailyOrders, products] = await Promise.all([
            totalOrders(selected),
            totalPaidOrders(selected),
            totalCollectedRevenue(selected),
            ordersByDateAndFulfillmentMethod(selected),
            topOrderedProducts(selected),
        ]);
        if (current) report.value = { orders, paidOrders, collectedRevenue, dailyOrders, products };
    } catch {
        if (current) error.value = 'No se pudo cargar el reporte de pedidos.';
    } finally {
        if (current) loading.value = false;
    }
}, { immediate: true });
</script>

<template>
    <section class="min-w-0 space-y-4" aria-labelledby="order-report-title">
        <h2 id="order-report-title" class="text-xl font-semibold">Pedidos y ventas</h2>
        <OrderReportFilters v-model="filters" :branches="branches" />

        <p v-if="branchError && !error" class="workspace-error" role="alert">No se pudieron cargar las sucursales para el filtro.</p>
        <p v-if="invalidRange" class="workspace-error" role="alert">La fecha inicial debe ser anterior o igual a la fecha final.</p>
        <p v-else-if="loading" class="workspace-notice" role="status">Cargando pedidos…</p>
        <p v-else-if="error" class="workspace-error" role="alert">{{ error }}</p>
        <template v-else-if="report">
            <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div class="workspace-metric">
                    <dt>Pedidos registrados</dt>
                    <dd>{{ report.orders }}</dd>
                </div>
                <div class="workspace-metric" data-tone="steel">
                    <dt>Pedidos pagados</dt>
                    <dd>{{ report.paidOrders }}</dd>
                </div>
                <div class="workspace-metric" data-tone="green">
                    <dt>Total cobrado</dt>
                    <dd class="wrap-anywhere">{{ currency.format(report.collectedRevenue) }}</dd>
                </div>
            </dl>
            <div class="grid gap-4 xl:grid-cols-2">
                <ReportChart
                    title="Pedidos por fecha y modalidad"
                    :labels="report.dailyOrders.map(({ date }) => formatDisplayDate(date, false))"
                    :series="[
                        { name: 'Domicilio', values: report.dailyOrders.map(({ delivery }) => delivery) },
                        { name: 'Recogida en sucursal', values: report.dailyOrders.map(({ pickup }) => pickup) },
                    ]"
                    empty-message="No hay pedidos con modalidad registrada para los filtros seleccionados."
                    stacked
                />
                <ReportChart
                    title="Productos más pedidos"
                    :labels="report.products.map(({ product }) => product)"
                    :series="[{ name: 'Unidades pedidas', values: report.products.map(({ units }) => units) }]"
                    empty-message="No hay productos pedidos para los filtros seleccionados."
                    horizontal
                />
            </div>
        </template>
    </section>
</template>
