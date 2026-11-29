<template>
    <section class="space-y-5">
        <header>
            <h1 class="workspace-title">Pedidos</h1>
            <p class="mt-1 text-sm text-ink-muted sm:text-base">Consulta el estado de los pedidos y actualiza sus datos de entrega.</p>
        </header>

        <dl class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div class="workspace-metric col-span-2 sm:col-span-1">
                <dt>Total de pedidos</dt><dd>{{ loading || loadError ? '—' : orders.length }}</dd>
            </div>
            <div class="workspace-metric" data-tone="green">
                <dt>Entregados</dt><dd>{{ loading || loadError ? '—' : completedCount }}</dd>
            </div>
            <div class="workspace-metric" data-tone="steel">
                <dt>Registrados</dt><dd>{{ loading || loadError ? '—' : registeredCount }}</dd>
            </div>
        </dl>

        <div class="workspace-card">
            <div class="border-b border-line px-4 py-4 sm:px-5">
                <label for="order-search" class="mb-1.5 block text-sm font-semibold">Buscar por ID o estado</label>
                <div class="relative">
                    <svg class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
                    </svg>
                    <input id="order-search" v-model="search" type="search" placeholder="Ej. PED-DEMO-001" class="workspace-field pl-9" />
                </div>
            </div>

            <p v-if="loading" class="workspace-notice" role="status">Cargando pedidos…</p>
            <p v-else-if="loadError" class="workspace-error m-4" role="alert">{{ loadError }}</p>
            <p v-else-if="!filteredOrders.length" class="workspace-notice" role="status">
                {{ search.trim() ? 'No hay pedidos que coincidan con la búsqueda.' : 'Aún no hay pedidos registrados.' }}
            </p>

            <template v-else>
                <div class="workspace-scroll overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-workspace-focus" role="region" aria-label="Tabla de pedidos" tabindex="0">
                    <table class="workspace-table min-w-[46rem]">
                        <thead>
                            <tr>
                                <th scope="col">Pedido</th>
                                <th scope="col">Fecha</th>
                                <th scope="col">Estado</th>
                                <th scope="col">Pago</th>
                                <th scope="col">Total</th>
                                <th scope="col">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="order in visibleOrders" :key="order.id">
                                <td class="max-w-56 font-semibold wrap-anywhere">{{ order.id }}</td>
                                <td class="whitespace-nowrap text-ink-muted tabular-nums">{{ formatDisplayDate(order.createdAt, false) }}</td>
                                <td><span class="workspace-badge whitespace-nowrap" :data-status="order.orderStatus">{{ formatDisplayLabel(order.orderStatus) }}</span></td>
                                <td><span class="workspace-badge whitespace-nowrap" :data-status="order.paymentStatus">{{ formatDisplayLabel(order.paymentStatus) }}</span></td>
                                <td class="font-semibold whitespace-nowrap tabular-nums">{{ currency.format(order.totalPrice) }}</td>
                                <td>
                                    <div class="flex gap-2">
                                        <button type="button" class="workspace-button" :aria-label="'Ver pedido ' + order.id" :disabled="detailLoading" @click="openOrder(order.id)">Ver</button>
                                        <button type="button" class="workspace-button" :aria-label="'Actualizar pedido ' + order.id" :disabled="detailLoading" @click="openOrder(order.id, true)">Actualizar</button>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <nav aria-label="Paginación de pedidos" class="workspace-pagination">
                    <button type="button" class="workspace-button workspace-icon-button" aria-label="Página anterior" title="Página anterior" :disabled="page === 1" @click="page--">
                        <svg class="lucide lucide-chevron-left size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                    </button>
                    <span class="workspace-page-indicator" aria-live="polite">Página {{ page }} de {{ totalPages }}</span>
                    <button type="button" class="workspace-button workspace-icon-button" aria-label="Página siguiente" title="Página siguiente" :disabled="page === totalPages" @click="page++">
                        <svg class="lucide lucide-chevron-right size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                    </button>
                </nav>
            </template>
        </div>

        <p v-if="detailLoading" class="text-sm text-ink-muted" role="status">Cargando pedido…</p>
        <p v-if="detailError" class="workspace-error" role="alert">{{ detailError }}</p>

        <OrderModal
            v-if="selectedOrder"
            :order="selectedOrder"
            :editable="editingOrder"
            @saved="applyOrderUpdate"
            @close="selectedOrder = null"
        />
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { formatDisplayDate, formatDisplayLabel } from '../../components/UI/formatDisplay';
import OrderModal from '../../components/orders/OrderModal.vue';
import type { OrderUpdate } from '../../features/orders/orders.interface';
import { getOrderById, getOrders } from '../../features/orders/useOrders';

const orders = ref<Awaited<ReturnType<typeof getOrders>>>([]);
const search = ref('');
const page = ref(1);
const pageSize = 5;
const loading = ref(true);
const loadError = ref('');
const selectedOrder = ref<Awaited<ReturnType<typeof getOrderById>>>(null);
const editingOrder = ref(false);
const detailLoading = ref(false);
const detailError = ref('');
const currency = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' });

const completedCount = computed(() =>
    orders.value.filter((order) => order.orderStatus === 'entregado').length
);
const registeredCount = computed(() =>
    orders.value.filter((order) => order.orderStatus === 'registrado').length
);

const filteredOrders = computed(() => {
    const term = search.value.trim().toLowerCase();
    return orders.value.filter((order) =>
        order.id.toLowerCase().includes(term) || order.orderStatus.toLowerCase().includes(term)
    );
});

const totalPages = computed(() => Math.ceil(filteredOrders.value.length / pageSize));
const visibleOrders = computed(() => {
    const start = (page.value - 1) * pageSize;
    return filteredOrders.value.slice(start, start + pageSize);
});

watch(search, () => {
    page.value = 1;
});

const openOrder = async (id: string, editable = false) => {
    editingOrder.value = editable;
    detailLoading.value = true;
    detailError.value = '';

    try {
        selectedOrder.value = await getOrderById(id);
        if (!selectedOrder.value) detailError.value = 'El pedido ya no está disponible.';
    } catch {
        detailError.value = 'No se pudo cargar el pedido.';
    } finally {
        detailLoading.value = false;
    }
};

const applyOrderUpdate = (changes: OrderUpdate) => {
    const order = orders.value.find(({ id }) => id === selectedOrder.value?.id);
    if (order) Object.assign(order, changes);

    selectedOrder.value = null;
    page.value = Math.min(page.value, Math.max(1, totalPages.value));
};

onMounted(async () => {
    try {
        orders.value = await getOrders();
    } catch (error) {
        loadError.value = 'No se pudieron cargar los pedidos.';
        console.error('No se pudieron cargar los pedidos:', error);
    } finally {
        loading.value = false;
    }
});
</script>
