<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref, watch } from 'vue';
import { getProductsByFilter } from '../../features/inventory/useInventory';
import { inventoryByProduct } from '../../features/reports/useReports';
import InventoryReportFilters from './UI/InventoryReportFilters.vue';

const ReportChart = defineAsyncComponent(() => import('./ReportChart.vue'));

const products = ref<string[]>([]);
const selectedProduct = ref('');
const stock = ref<Awaited<ReturnType<typeof inventoryByProduct>> | null>(null);
const loadingCatalog = ref(true);
const loadingStock = ref(false);
const error = ref('');

onMounted(async () => {
    try {
        const catalog = await getProductsByFilter({});
        const names = catalog.map(({ product }) => product.trim()).filter(Boolean);
        products.value = [...new Set(names)].sort((first, second) => first.localeCompare(second, 'es-CO'));
        selectedProduct.value = products.value[0] ?? '';
    } catch {
        error.value = 'No se pudo cargar el catálogo de productos.';
    } finally {
        loadingCatalog.value = false;
    }
});

watch(selectedProduct, async (product, _, onCleanup) => {
    if (!product) return;

    let current = true;
    onCleanup(() => { current = false; });
    loadingStock.value = true;
    error.value = '';

    try {
        const result = await inventoryByProduct({ product });
        if (current) stock.value = result;
    } catch {
        if (current) error.value = 'No se pudo consultar el inventario del producto.';
    } finally {
        if (current) loadingStock.value = false;
    }
});
</script>

<template>
    <section class="min-w-0 space-y-4" aria-labelledby="inventory-report-title">
        <h2 id="inventory-report-title" class="text-xl font-semibold">Inventario</h2>
        <InventoryReportFilters v-model="selectedProduct" :products="products" />

        <p v-if="loadingCatalog || loadingStock" class="workspace-notice" role="status">Cargando inventario…</p>
        <p v-else-if="error" class="workspace-error" role="alert">{{ error }}</p>
        <p v-else-if="!selectedProduct" class="workspace-notice" role="status">No hay productos disponibles en el catálogo.</p>
        <template v-else-if="stock">
            <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <ReportChart
                    :title="`Unidades por sucursal · ${selectedProduct}`"
                    :labels="stock.branches.map(({ branch }) => branch)"
                    :series="[{ name: 'Unidades disponibles', values: stock.branches.map(({ availableUnits }) => availableUnits) }]"
                    empty-message="No hay existencias registradas para este producto."
                    horizontal
                />

                <section class="workspace-card min-w-0 overflow-hidden" aria-labelledby="inventory-skus-title">
                    <h3 id="inventory-skus-title" class="px-4 py-4 text-base font-semibold sm:px-5 sm:text-lg">
                        SKU con existencias
                    </h3>
                    <div
                        v-if="stock.availableSkus.length"
                        role="region"
                        aria-label="Lista de SKU disponibles"
                        tabindex="0"
                        class="workspace-scroll max-h-72 overflow-y-auto overscroll-y-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-workspace-focus"
                    >
                        <table class="workspace-table table-fixed" aria-labelledby="inventory-skus-title">
                            <thead class="sticky top-0 z-10 bg-surface">
                                <tr>
                                    <th scope="col">SKU</th>
                                    <th scope="col" class="w-24 text-right">Unidades</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="item in stock.availableSkus" :key="item.sku">
                                    <td class="wrap-anywhere">
                                        <span class="font-medium">{{ item.sku }}</span>
                                        <p v-if="item.size || item.color" class="mt-0.5 text-xs text-ink-muted">
                                            {{ [item.size, item.color].filter(Boolean).join(' · ') }}
                                        </p>
                                    </td>
                                    <td class="text-right font-semibold text-workspace-focus tabular-nums">{{ item.availableUnits }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p v-else class="workspace-notice" role="status">Este producto no tiene SKU con existencias.</p>
                </section>
            </div>

            <section v-if="stock.variants.length" class="workspace-card overflow-hidden" aria-labelledby="inventory-variants-title">
                <h3 id="inventory-variants-title" class="px-4 py-4 text-base font-semibold sm:px-5 sm:text-lg">
                    Tallas y colores en todas las sucursales
                </h3>
                <table class="workspace-table table-fixed" aria-labelledby="inventory-variants-title">
                    <thead>
                        <tr>
                            <th scope="col">Talla</th>
                            <th scope="col">Color</th>
                            <th scope="col" class="text-right">Unidades</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="variant in stock.variants" :key="JSON.stringify([variant.size, variant.color])">
                            <td class="wrap-anywhere">{{ variant.size || '—' }}</td>
                            <td class="wrap-anywhere">{{ variant.color || '—' }}</td>
                            <td class="text-right font-semibold text-workspace-focus tabular-nums">{{ variant.availableUnits }}</td>
                        </tr>
                    </tbody>
                </table>
            </section>

        </template>
    </section>
</template>
