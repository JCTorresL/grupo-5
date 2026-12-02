<script setup lang="ts">
import type { DispatchBranch } from '../../../features/orders/orders.interface';
import type { OrderReportFilters } from '../../../features/reports/reports.interface';

defineProps<{
    branches: Pick<DispatchBranch, 'id' | 'name'>[];
}>();

const filters = defineModel<OrderReportFilters>({ required: true });
</script>

<template>
    <fieldset class="workspace-card grid min-w-0 gap-4 p-4 sm:grid-cols-3 sm:p-5">
        <legend class="sr-only">Filtros de pedidos</legend>
        <div>
            <label for="order-report-start" class="mb-1.5 block text-sm font-semibold">Fecha inicial</label>
            <input id="order-report-start" v-model="filters.startDate" type="date" class="workspace-field" />
        </div>
        <div>
            <label for="order-report-end" class="mb-1.5 block text-sm font-semibold">Fecha final</label>
            <input id="order-report-end" v-model="filters.endDate" type="date" class="workspace-field" />
        </div>
        <div>
            <label for="order-report-branch" class="mb-1.5 block text-sm font-semibold">Sucursal de despacho</label>
            <select id="order-report-branch" v-model="filters.branchId" class="workspace-field" :disabled="!branches.length">
                <option value="">Todas las sucursales</option>
                <option v-for="branch in branches" :key="branch.id" :value="branch.id">{{ branch.name }}</option>
            </select>
        </div>
    </fieldset>
</template>
